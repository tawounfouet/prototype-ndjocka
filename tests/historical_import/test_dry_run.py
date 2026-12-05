"""Synthetic-only tests for the private Excel dry-run. No real member data."""
import importlib.util
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path

from openpyxl import Workbook

MODULE_PATH = Path(__file__).resolve().parents[2] / "scripts" / "historical-import" / "dry_run.py"
spec = importlib.util.spec_from_file_location("ndjocka_dry_run", MODULE_PATH)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class DryRunTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "synthetic.xlsx"
        book = Workbook()
        members = book.active
        members.title = module.MEMBER_SHEET
        members["A1"] = "ID membre"
        members["A2"] = "M001-26"
        members["A3"] = "M002-26"
        members["B2"] = "Private name not to be exported"
        members["B3"] = "Another private name"
        sheet = book.create_sheet(module.SOURCE_SHEET)
        loans = [
            (8, "P001-26", "M001-26", date(2026, 1, 1), 1000, 400, 600, "OUVERT"),
            (9, "P002-26", "M002-26", date(2026, 2, 1), 52.50, 52.63, 0, "SOLDÉ"),
        ]
        for row, ref, member, loan_date, principal, repaid, balance, status in loans:
            for column, value in {
                "A": ref, "B": member, "C": loan_date, "D": principal,
                "H": "Sensitive client address", "I": repaid, "J": balance, "K": status
            }.items():
                sheet[f"{column}{row}"] = value
        for row, ident, loan, member, amount in [
            (215, "R001-26", "P001-26", "M001-26", 400),
            (216, "R002-26", "P002-26", "M002-26", 52.63),
        ]:
            for column, value in {"A": ident, "B": loan, "C": member,
                                  "D": date(2026, 3, 1), "E": amount}.items():
                sheet[f"{column}{row}"] = value
        book.save(self.path)
        book.close()

    def test_exact_cents_and_null(self):
        self.assertEqual(module.cents("1 000,00"), 100000)
        self.assertEqual(module.cents("52.63"), 5263)
        self.assertEqual(module.cents(None), None)
        with self.assertRaises(ValueError):
            module.cents("10.001")
        with self.assertRaises(ValueError):
            module.cents("1,000.50")

    def test_counts_arithmetic_and_historical_exception(self):
        report = module.inspect(self.path)
        self.assertEqual(report["counts"], {"members": 2, "loans": 2, "repayments": 2})
        totals = report["totals_cents"]
        self.assertEqual(totals["capital_granted"], 105250)
        self.assertEqual(totals["capital_repaid_movements"], 45263)
        self.assertEqual(totals["arithmetic_outstanding"], 59987)
        self.assertEqual(totals["source_displayed_outstanding"], 60000)
        self.assertEqual(totals["difference_source_minus_arithmetic"], 13)
        self.assertEqual(report["gates"]["publication"], "NO_GO")
        historical = [x for x in report["issues"] if x["code"] == "HIST-001"]
        self.assertEqual(len(historical), 1)
        self.assertEqual(historical[0]["reference"], "P002-26")
        self.assertEqual(historical[0]["delta_cents"], 13)

    def test_output_is_redacted_and_fingerprint_is_checked(self):
        report = module.inspect(self.path)
        output = json.dumps(report, ensure_ascii=False)
        self.assertNotIn("Sensitive client address", output)
        self.assertNotIn("Private name", output)
        self.assertNotIn("Another private name", output)
        self.assertNotIn("52.63", output)
        self.assertIsNone(report["source_as_of_date"])
        self.assertEqual(report["source_sha256"], module.source_sha256(self.path))
        with self.assertRaises(ValueError):
            module.inspect(self.path, expected_sha="0" * 64)

    def test_orphan_and_partial_rows_are_not_silently_discarded(self):
        book = Workbook()
        members = book.active
        members.title = module.MEMBER_SHEET
        sheet = book.create_sheet(module.SOURCE_SHEET)
        sheet["B10"] = "M001-26"
        sheet["D10"] = 100
        sheet["A215"] = "R001-26"
        sheet["B215"] = "P999-26"
        sheet["C215"] = "M001-26"
        sheet["D215"] = date(2026, 2, 1)
        sheet["E215"] = 50
        invalid = Path(self.temp.name) / "invalid.xlsx"
        book.save(invalid)
        book.close()
        codes = [item["code"] for item in module.inspect(invalid)["issues"]]
        self.assertIn("DQ_PARTIAL_OR_INVALID_LOAN_ROW", codes)
        self.assertIn("DQ_ORPHAN_REPAYMENT", codes)

    def test_no_network_or_database_writer(self):
        source = MODULE_PATH.read_text(encoding="utf-8")
        for forbidden in ("psycopg", "requests.post(", "supabase.create_client",
                          ".from_(", "service_role", "urllib.request"):
            self.assertNotIn(forbidden, source)


if __name__ == "__main__":
    unittest.main()
