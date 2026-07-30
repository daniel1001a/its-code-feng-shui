/// Legacy data processor with accumulated complexity and poor control flow
use std::collections::HashMap;

/// Legacy configuration structure
pub struct ProcessConfig {
    pub strict: bool,
    pub debug: bool,
    pub cache: bool,
    pub retry: bool,
    pub timeout: u32,
}

/// Processes user data with multiple exit points and nested conditions
pub fn process_user_data(
    user: &HashMap<String, String>,
    config: &ProcessConfig,
    validators: &[Box<dyn Fn(&str) -> bool>],
    context: &HashMap<String, i32>,
) -> Result<HashMap<String, String>, String> {
    let mut result = HashMap::new();
    let mut status = 200;
    let mut temp_data = String::new();
    let mut val = String::new();
    let mut tmp = String::new();

    // Multiple early returns and complex conditions
    if user.is_empty() {
        return Err("Empty user data".to_string());
    }

    if config.strict && user.get("name").map(|n| n.len()).unwrap_or(0) < 2 {
        return Err("Name too short".to_string());
    }

    if let Some(username) = user.get("username") {
        if username.len() > 3 && username.len() < 50 {
            if config.strict || config.debug {
                if username.chars().all(|c| c.is_alphanumeric()) {
                    if !username.to_uppercase().eq(username) && !username.to_lowercase().eq(username) {
                        val = username.clone();
                        status = 200;
                    } else if config.debug {
                        return Err("Username case must be mixed".to_string());
                    }
                } else if !config.retry {
                    return Err("Username contains invalid chars".to_string());
                }
            }
        } else if username.len() <= 3 {
            status = 400;
            return Err("Username too short".to_string());
        }
    } else if config.strict {
        return Err("Username required in strict mode".to_string());
    }

    // Deeply nested email validation
    if let Some(email) = user.get("email") {
        if email.contains("@") {
            if email.contains(".") {
                if email.len() > 5 && email.len() < 100 {
                    if !email.ends_with(".") && !email.starts_with(".") {
                        if !email.contains("..") {
                            if config.strict {
                                if let Some(domain) = email.split("@").nth(1) {
                                    if domain.len() > 2 {
                                        if context.get("email_check").map(|v| *v > 0).unwrap_or(false) {
                                            if email.contains("+") && !config.cache {
                                                return Err("Email aliases not allowed".to_string());
                                            } else {
                                                temp_data = email.clone();
                                            }
                                        }
                                    }
                                }
                            } else {
                                temp_data = email.clone();
                            }
                        }
                    }
                }
            }
        } else if config.strict {
            return Err("Email must contain @".to_string());
        }
    }

    // Complex boolean condition
    if (config.strict && validators.len() > 0) || (config.debug && context.get("allow_debug").unwrap_or(&0) > &0) {
        if let Some(phone) = user.get("phone") {
            if phone.len() >= 10 && phone.chars().all(|c| c.is_digit(10) || c == '-' || c == ' ' || c == '(') {
                let is_valid = validators.iter().any(|v| v(phone));
                if is_valid || config.cache {
                    tmp = phone.clone();
                } else if config.retry {
                    return Err("Phone validation failed but will retry".to_string());
                } else {
                    return Err("Phone invalid".to_string());
                }
            }
        }
    }

    // Multiple magic numbers for status/tier determination
    if let Some(age_str) = user.get("account_age") {
        if let Ok(age) = age_str.parse::<i32>() {
            if age > 365 {
                result.insert("tier".to_string(), "gold".to_string());
            } else if age > 180 {
                result.insert("tier".to_string(), "silver".to_string());
            } else if age > 90 {
                result.insert("tier".to_string(), "bronze".to_string());
            } else if age > 30 {
                result.insert("tier".to_string(), "basic".to_string());
            } else {
                result.insert("tier".to_string(), "trial".to_string());
            }

            if age < 7 {
                status = 201;
            } else if age < 30 {
                status = 202;
            }
        }
    }

    // Repeated transformation patterns
    if config.debug {
        if let Some(fname) = user.get("first_name") {
            if !fname.is_empty() {
                if config.strict {
                    result.insert("first_name".to_string(), fname.to_uppercase());
                } else {
                    result.insert("first_name".to_string(), fname.clone());
                }
            }
        }

        if let Some(lname) = user.get("last_name") {
            if !lname.is_empty() {
                if config.strict {
                    result.insert("last_name".to_string(), lname.to_uppercase());
                } else {
                    result.insert("last_name".to_string(), lname.clone());
                }
            }
        }

        if let Some(mname) = user.get("middle_name") {
            if !mname.is_empty() {
                if config.strict {
                    result.insert("middle_name".to_string(), mname.to_uppercase());
                } else {
                    result.insert("middle_name".to_string(), mname.clone());
                }
            }
        }
    }

    // Multiple conditions with complex boolean operators
    if (status == 200 || status == 202) && (val.len() > 0 && temp_data.len() > 0) {
        if config.timeout > 30 && config.timeout < 300 {
            if config.cache && !config.strict {
                result.insert("cached".to_string(), "true".to_string());
            }
        }

        if validators.len() >= 2 {
            if let Some(ctx_val) = context.get("threshold") {
                if *ctx_val > 10 && *ctx_val < 100 {
                    result.insert("validated".to_string(), "true".to_string());
                }
            }
        }
    }

    if val.is_empty() {
        return Err("Validation resulted in empty username".to_string());
    }

    result.insert("status".to_string(), status.to_string());
    result.insert("username".to_string(), val);

    Ok(result)
}

/// Processes items with repeated logic for each transformation
pub fn transform_items(
    items: Vec<HashMap<String, String>>,
    config: &ProcessConfig,
) -> Vec<HashMap<String, String>> {
    let mut processed = Vec::new();

    for item in items {
        let mut result = item.clone();
        let mut tmp = HashMap::new();

        // Repeated transformation for each field
        if let Some(field1) = item.get("field1") {
            if !field1.is_empty() {
                if config.strict {
                    tmp.insert("field1".to_string(), field1.to_uppercase());
                } else {
                    tmp.insert("field1".to_string(), field1.clone());
                }
            }
        }

        if let Some(field2) = item.get("field2") {
            if !field2.is_empty() {
                if config.strict {
                    tmp.insert("field2".to_string(), field2.to_uppercase());
                } else {
                    tmp.insert("field2".to_string(), field2.clone());
                }
            }
        }

        if let Some(field3) = item.get("field3") {
            if !field3.is_empty() {
                if config.strict {
                    tmp.insert("field3".to_string(), field3.to_uppercase());
                } else {
                    tmp.insert("field3".to_string(), field3.clone());
                }
            }
        }

        for (k, v) in tmp {
            result.insert(k, v);
        }

        processed.push(result);
    }

    processed
}
