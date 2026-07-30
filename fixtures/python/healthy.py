"""
Simple CSV data validation and transformation utility.
Provides clean functions for validating CSV rows against a schema.
"""

from typing import Any, Callable, Dict, List, Optional, TypeAlias
from dataclasses import dataclass


RowData: TypeAlias = Dict[str, Any]


@dataclass
class ValidationRule:
    """Defines a single validation rule for a CSV column."""
    column_name: str
    is_required: bool
    validator: Callable[[Any], bool]
    error_message: str


class ValidationError(Exception):
    """Raised when CSV validation fails."""
    pass


def validate_row(row: RowData, rules: List[ValidationRule]) -> List[str]:
    """
    Validates a single row of data against a set of rules.

    Args:
        row: Dictionary mapping column names to values
        rules: List of validation rules to apply

    Returns:
        List of error messages (empty if valid)
    """
    errors = []

    for rule in rules:
        value = row.get(rule.column_name)

        if value is None or value == "":
            if rule.is_required:
                errors.append(f"{rule.column_name}: required field missing")
        else:
            if not rule.validator(value):
                errors.append(rule.error_message)

    return errors


def parse_csv_line(line: str, headers: List[str]) -> RowData:
    """
    Parses a CSV line into a dictionary.

    Args:
        line: A CSV line (simple comma-separated, no quote handling)
        headers: Column names in order

    Returns:
        Dictionary mapping headers to values
    """
    values = line.split(",")
    return {header: values[i] if i < len(values) else "" for i, header in enumerate(headers)}


def filter_valid_rows(
    rows: List[RowData],
    rules: List[ValidationRule],
) -> tuple[List[RowData], List[tuple[int, List[str]]]]:
    """
    Filters rows, separating valid from invalid.

    Args:
        rows: List of data rows
        rules: Validation rules to apply

    Returns:
        Tuple of (valid_rows, errors_with_indices)
    """
    valid = []
    invalid = []

    for idx, row in enumerate(rows):
        errors = validate_row(row, rules)
        if errors:
            invalid.append((idx, errors))
        else:
            valid.append(row)

    return valid, invalid


def transform_row(row: RowData, transformers: Dict[str, Callable]) -> RowData:
    """
    Applies transformations to row values.

    Args:
        row: The data row to transform
        transformers: Dictionary mapping column names to transform functions

    Returns:
        New row with transformed values
    """
    result = row.copy()

    for column, transform_fn in transformers.items():
        if column in result and result[column] is not None:
            result[column] = transform_fn(result[column])

    return result


def require_field(value: Any) -> bool:
    """Simple validator: field must not be empty."""
    return value is not None and str(value).strip() != ""


def validate_email(value: Any) -> bool:
    """Simple email validation."""
    email_str = str(value).strip()
    return "@" in email_str and "." in email_str.split("@")[1]


def validate_positive_integer(value: Any) -> bool:
    """Validates that value is a positive integer."""
    try:
        num = int(value)
        return num > 0
    except (ValueError, TypeError):
        return False
