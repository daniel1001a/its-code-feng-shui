package validator

import (
	"fmt"
	"strings"
)

// Rule defines a validation rule for a single field.
type Rule struct {
	FieldName    string
	IsRequired   bool
	MaxLength    int
	Pattern      string
	CustomCheck  func(string) bool
	ErrorMessage string
}

// ValidationResult contains the outcome of validating a record.
type ValidationResult struct {
	Valid  bool
	Errors []string
}

// ValidateField checks a single field against its rule.
func ValidateField(value string, rule Rule) error {
	if value == "" && rule.IsRequired {
		return fmt.Errorf("%s is required", rule.FieldName)
	}

	if value != "" {
		if rule.MaxLength > 0 && len(value) > rule.MaxLength {
			return fmt.Errorf("%s exceeds maximum length of %d", rule.FieldName, rule.MaxLength)
		}

		if rule.Pattern != "" {
			// Simple pattern check (not regex, just contains)
			if !strings.Contains(value, rule.Pattern) {
				return fmt.Errorf("%s does not match pattern", rule.FieldName)
			}
		}

		if rule.CustomCheck != nil {
			if !rule.CustomCheck(value) {
				return fmt.Errorf(rule.ErrorMessage)
			}
		}
	}

	return nil
}

// ValidateRecord checks all fields in a record against rules.
func ValidateRecord(data map[string]string, rules []Rule) ValidationResult {
	result := ValidationResult{Valid: true, Errors: []string{}}

	for _, rule := range rules {
		value := data[rule.FieldName]
		if err := ValidateField(value, rule); err != nil {
			result.Valid = false
			result.Errors = append(result.Errors, err.Error())
		}
	}

	return result
}

// FilterRecords separates valid and invalid records.
func FilterRecords(
	records []map[string]string,
	rules []Rule,
) (valid []map[string]string, invalid []map[string]string) {
	for _, record := range records {
		result := ValidateRecord(record, rules)
		if result.Valid {
			valid = append(valid, record)
		} else {
			invalid = append(invalid, record)
		}
	}
	return
}

// TransformValue applies a transformation function to a value.
func TransformValue(value string, transform func(string) string) string {
	if value == "" {
		return value
	}
	return transform(value)
}

// NormalizeWhitespace removes extra whitespace from a string.
func NormalizeWhitespace(value string) string {
	return strings.Join(strings.Fields(value), " ")
}

// TrimSpecialChars removes common punctuation from a string.
func TrimSpecialChars(value string) string {
	chars := "!@#$%^&*()-_=+[]{}|;:',.<>?/"
	return strings.Trim(value, chars)
}

// IsValidEmail performs basic email validation.
func IsValidEmail(value string) bool {
	parts := strings.Split(value, "@")
	if len(parts) != 2 {
		return false
	}
	domain := parts[1]
	return strings.Contains(domain, ".")
}

// IsValidPhoneNumber checks if a string contains only digits and common separators.
func IsValidPhoneNumber(value string) bool {
	for _, char := range value {
		if !strings.ContainsRune("0123456789 -().", char) {
			return false
		}
	}
	return len(value) >= 10
}
