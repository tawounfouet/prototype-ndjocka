#!/usr/bin/env python3
"""NDJOCKA 2026: local, read-only Excel extraction and aggregate reconciliation.

Never connects to Supabase, sends network requests, or publishes raw members.
Requires an explicitly supplied original XLSX file. Output is redacted JSON.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

from openpyxl import load_workbook

SOURCE_SHEET = "PRÊTS & REMBOURSEMENTS · SAISIE DIRECTE"
MEMBER_SHEET = "Liste des membres"
MAPPING_VERSION = "ndjocka-loans-import-v0.1.0"
LOAN_PATTERN = re.compile(r"^P\d{3}-26$")
REPAYMENT_PATTERN = re.compile(r"^R\d{3}-26$")
MEMBER_PATTERN = re.compile(r"^M\d{3}-26$")
LOAN_ROWS = range(8, 208)
REPAYMENT_ROWS = range(215, 515)
CENTS_LIMIT = 10**14 - 1


def cents(value):
    """Convert exact Excel monetary values to integral cents; never use float math."""
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        raise ValueError("Invalid boolean money")
    raw = str(value).strip().replace("\u00a0", "").replace("\u202f", "").replace(" ", "")
    if raw.count(",") > 1 or ("," in raw and "." in raw):
        raise ValueError("Ambiguous monetary separators")
    raw = raw.replace(",", ".")
    if not re.fullmatch(r"[+-]?\d+(?:\.\d+)?", raw):
        raise ValueError("Invalid monetary representation")
    try:
        amount = Decimal(raw) * 100
    except InvalidOperation as exc:
        raise ValueError("Invalid decimal amount") from exc
    if not amount.is_finite() or amount != amount.to_integral_value() or abs(amount) > CENTS_LIMIT:
        raise ValueError("Not an exact amount in cents")
    return int(amount)


def civil_date(value):
    """Return a literal civil date, never infer a contract date from a month."""
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value.date().isoformat()
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, str):
        try:
            return date.fromisoformat(value.strip()).isoformat()
        except ValueError:
            pass
    raise ValueError("Missing or invalid civil date")


def issue(code, excel_row, ref=None, delta_cents=None):
    item = {"code": code, "row": excel_row}
    if ref and (LOAN_PATTERN.fullmatch(ref) or REPAYMENT_PATTERN.fullmatch(ref)):
        item["reference"] = ref
    if delta_cents is not None:
        item["delta_cents"] = delta_cents
    return item


def source_sha256(path):
    digest = hashlib.sha256()
    with Path(path).open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def inspect(path, expected_sha=None):
    path = Path(path)
    if path.suffix.lower() != ".xlsx" or not path.is_file():
        raise ValueError("Provide an existing .xlsx file; no online download is performed")
    fingerprint = source_sha256(path)
    if expected_sha and fingerprint.lower() != expected_sha.lower():
        raise ValueError("Source fingerprint mismatch: extraction refused")
    book = load_workbook(path, read_only=True, data_only=True)
    try:
        for name in (SOURCE_SHEET, MEMBER_SHEET):
            if name not in book.sheetnames:
                raise ValueError("Required source sheet missing; extraction refused")
        member_sheet = book[MEMBER_SHEET]
        members = set()
        for row in member_sheet.iter_rows(min_row=1, max_row=member_sheet.max_row,
                                          min_col=1, max_col=2, values_only=True):
            for value in row:
                if isinstance(value, str) and MEMBER_PATTERN.fullmatch(value.strip()):
                    members.add(value.strip())

        sheet = book[SOURCE_SHEET]
        problems = []
        loans = {}
        loan_status = Counter()
        for row_number, row in zip(LOAN_ROWS, sheet.iter_rows(min_row=8, max_row=207,
                                                        min_col=1, max_col=11, values_only=True)):
            row = list(row)
            ident = str(row[0]).strip() if row[0] is not None else ""
            if not LOAN_PATTERN.fullmatch(ident):
                if ident or any(row[i] not in (None, "") for i in (1, 2, 3)):
                    problems.append(issue("DQ_PARTIAL_OR_INVALID_LOAN_ROW", row_number))
                continue
            if ident in loans:
                problems.append(issue("DQ_DUPLICATE_LOAN", row_number, ident))
                continue
            member = str(row[1]).strip() if row[1] is not None else ""
            if not MEMBER_PATTERN.fullmatch(member) or member not in members:
                problems.append(issue("DQ_MEMBER_REF_UNRESOLVED", row_number, ident))
            try:
                initial = cents(row[3])
                if initial is None or initial <= 0:
                    raise ValueError("Invalid capital")
            except ValueError:
                initial = None
                problems.append(issue("DQ_LOAN_CAPITAL_INVALID", row_number, ident))
            try:
                recorded = civil_date(row[2])
                if recorded is None:
                    problems.append(issue("DQ_LOAN_DATE_MISSING", row_number, ident))
            except ValueError:
                recorded = None
                problems.append(issue("DQ_LOAN_DATE_INVALID", row_number, ident))
            controls = []
            for index in (8, 9):
                try:
                    controls.append(cents(row[index]))
                except ValueError:
                    controls.append(None)
                    problems.append(issue("DQ_LOAN_CONTROL_INVALID", row_number, ident))
            status = str(row[10]).strip().upper() if row[10] is not None else ""
            loan_status[status or "UNKNOWN"] += 1
            if status not in {"OUVERT", "SOLDÉ"}:
                problems.append(issue("DQ_SOURCE_STATUS_UNKNOWN", row_number, ident))
            loans[ident] = {
                "member": member, "initial": initial, "repaid_control": controls[0],
                "balance_control": controls[1], "on": recorded, "excel_row": row_number
            }

        repayments = {}
        paid_by_loan = defaultdict(int)
        for row_number, row in zip(REPAYMENT_ROWS, sheet.iter_rows(min_row=215, max_row=514,
                                                             min_col=1, max_col=5, values_only=True)):
            row = list(row)
            ident = str(row[0]).strip() if row[0] is not None else ""
            if not REPAYMENT_PATTERN.fullmatch(ident):
                if ident or any(row[i] not in (None, "") for i in (1, 2, 3, 4)):
                    problems.append(issue("DQ_PARTIAL_OR_INVALID_REPAYMENT_ROW", row_number))
                continue
            if ident in repayments:
                problems.append(issue("DQ_DUPLICATE_REPAYMENT", row_number, ident))
                continue
            loan_ref = str(row[1]).strip() if row[1] is not None else ""
            member = str(row[2]).strip() if row[2] is not None else ""
            if loan_ref not in loans:
                problems.append(issue("DQ_ORPHAN_REPAYMENT", row_number, ident))
            elif member != loans[loan_ref]["member"]:
                problems.append(issue("DQ_REPAYMENT_MEMBER_MISMATCH", row_number, ident))
            try:
                amount = cents(row[4])
                if amount is None or amount <= 0:
                    raise ValueError("Invalid repayment")
            except ValueError:
                amount = None
                problems.append(issue("DQ_REPAYMENT_AMOUNT_INVALID", row_number, ident))
            try:
                paid_date = civil_date(row[3])
                if paid_date is None:
                    problems.append(issue("DQ_REPAYMENT_DATE_MISSING", row_number, ident))
            except ValueError:
                paid_date = None
                problems.append(issue("DQ_REPAYMENT_DATE_INVALID", row_number, ident))
            if loan_ref in loans and paid_date and loans[loan_ref]["on"]:
                if paid_date < loans[loan_ref]["on"]:
                    problems.append(issue("DQ_REPAYMENT_BEFORE_LOAN", row_number, ident))
            repayments[ident] = {"loan_ref": loan_ref, "amount": amount}
            if loan_ref in loans and amount is not None:
                paid_by_loan[loan_ref] += amount

        initial_total = sum(v["initial"] or 0 for v in loans.values())
        paid_total = sum(v["amount"] or 0 for v in repayments.values())
        balance_control_total = sum(v["balance_control"] or 0 for v in loans.values())
        for ref, loan in loans.items():
            if loan["initial"] is None:
                continue
            paid = paid_by_loan[ref]
            remaining = loan["initial"] - paid
            if paid > loan["initial"]:
                problems.append(issue("HIST-001" if ref == "P002-26" else "DQ_OVERPAYMENT",
                                      loan["excel_row"], ref, paid - loan["initial"]))
            if loan["repaid_control"] is not None and paid != loan["repaid_control"]:
                problems.append(issue("DQ_REPAID_CONTROL_MISMATCH", loan["excel_row"], ref,
                                      loan["repaid_control"] - paid))
            if loan["balance_control"] is not None and loan["balance_control"] != remaining:
                problems.append(issue("DQ_BALANCE_CONTROL_MISMATCH", loan["excel_row"], ref,
                                      loan["balance_control"] - remaining))

        # Fixed allowlist: no names, addresses, phone numbers, emails, or raw row values.
        return {
            "mode": "READ_ONLY_DRY_RUN", "status": "NOT_APPROVED_FOR_PUBLICATION",
            "source_sha256": fingerprint, "source_sheet": SOURCE_SHEET,
            "mapping_version": MAPPING_VERSION, "source_as_of_date": None,
            "counts": {"members": len(members), "loans": len(loans), "repayments": len(repayments)},
            "status_source": dict(sorted(loan_status.items())),
            "totals_cents": {
                "capital_granted": initial_total,
                "capital_repaid_movements": paid_total,
                "arithmetic_outstanding": initial_total - paid_total,
                "source_displayed_outstanding": balance_control_total,
                "difference_source_minus_arithmetic":
                    balance_control_total - (initial_total - paid_total)
            },
            "issues": sorted(problems, key=lambda x: (x["row"], x["code"])),
            "gates": {"historical_staging": "NO_GO", "publication": "NO_GO",
                      "financial_writes": "NO_GO", "HIST-001": "PENDING"}
        }
    finally:
        book.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", help="Private local XLSX; never committed to Git")
    parser.add_argument("--expected-sha256", help="Fail closed if source changed")
    parser.add_argument("--output", help="Optional aggregate-only JSON report")
    arguments = parser.parse_args(argv)
    try:
        report = inspect(arguments.workbook, expected_sha=arguments.expected_sha256)
        rendered = json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        if arguments.output:
            output = Path(arguments.output)
            if output.resolve() == Path(arguments.workbook).resolve():
                raise ValueError("Output must not overwrite the source workbook")
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_text(rendered, encoding="utf-8")
        else:
            print(rendered, end="")
        return 0
    except (ValueError, OSError) as exc:
        # Never echo supplied cell data or private paths.
        print("Extraction refused: " + type(exc).__name__)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
