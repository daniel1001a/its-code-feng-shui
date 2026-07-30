/// A lightweight string token filter utility.
/// Provides clean functions for analyzing and filtering text tokens.

use std::collections::HashSet;

/// Represents a single token filter rule.
#[derive(Clone, Debug)]
pub struct FilterRule {
    pub min_length: usize,
    pub max_length: usize,
    pub exclude_patterns: Vec<String>,
    pub require_alphabetic: bool,
}

impl FilterRule {
    /// Creates a new filter rule with defaults.
    pub fn new() -> Self {
        Self {
            min_length: 1,
            max_length: 100,
            exclude_patterns: Vec::new(),
            require_alphabetic: false,
        }
    }

    /// Checks if a token passes this rule.
    pub fn matches(&self, token: &str) -> bool {
        if token.len() < self.min_length || token.len() > self.max_length {
            return false;
        }

        if self.require_alphabetic && !token.chars().any(|c| c.is_alphabetic()) {
            return false;
        }

        !self.exclude_patterns.iter().any(|p| token.contains(p))
    }
}

/// Splits text into tokens by whitespace.
pub fn tokenize(text: &str) -> Vec<&str> {
    text.split_whitespace().collect()
}

/// Filters tokens according to a rule.
pub fn filter_tokens(tokens: Vec<&str>, rule: &FilterRule) -> Vec<String> {
    tokens
        .into_iter()
        .filter(|token| rule.matches(token))
        .map(|s| s.to_string())
        .collect()
}

/// Counts unique tokens in a text.
pub fn count_unique_tokens(text: &str) -> usize {
    let tokens = tokenize(text);
    let unique: HashSet<_> = tokens.into_iter().collect();
    unique.len()
}

/// Finds the most common token in a text.
pub fn most_common_token(text: &str) -> Option<String> {
    let tokens = tokenize(text);
    if tokens.is_empty() {
        return None;
    }

    let mut counts: std::collections::HashMap<&str, usize> = std::collections::HashMap::new();
    for token in tokens {
        *counts.entry(token).or_insert(0) += 1;
    }

    counts
        .into_iter()
        .max_by_key(|&(_, count)| count)
        .map(|(token, _)| token.to_string())
}

/// Normalizes text by removing punctuation and lowercasing.
pub fn normalize_text(text: &str) -> String {
    text.chars()
        .filter(|c| c.is_alphanumeric() || c.is_whitespace())
        .collect::<String>()
        .to_lowercase()
}

/// Checks if all tokens in a text are alphabetic.
pub fn all_alphabetic(text: &str) -> bool {
    tokenize(text).iter().all(|t| t.chars().all(|c| c.is_alphabetic()))
}

/// Returns tokens sorted by length, descending.
pub fn tokens_by_length(text: &str) -> Vec<String> {
    let mut tokens: Vec<_> = tokenize(text).iter().map(|s| s.to_string()).collect();
    tokens.sort_by(|a, b| b.len().cmp(&a.len()));
    tokens
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_tokenize() {
        let text = "hello world test";
        assert_eq!(tokenize(text), vec!["hello", "world", "test"]);
    }

    #[test]
    fn test_filter_basic() {
        let rule = FilterRule::new();
        let tokens = vec!["hello", "world"];
        let filtered = filter_tokens(tokens, &rule);
        assert_eq!(filtered.len(), 2);
    }

    #[test]
    fn test_count_unique() {
        assert_eq!(count_unique_tokens("hello world hello"), 2);
    }
}
