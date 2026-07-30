// Form validation engine with poor structure
// This is a real-world example of form processing that has accumulated technical debt

interface FormData {
  username: string;
  email: string;
  password: string;
  age: number;
  country: string;
  acceptTerms: boolean;
  newsletter: boolean;
  data: string;
  tmp: string;
}

/**
 * Validates and processes form submission
 * This function has accumulated logic over years of feature requests
 */
export function processFormSubmission(
  formData: FormData,
  mode: string,
  debug: boolean,
  opts: any,
  callback: any,
  ctx: any,
): object {
  let result = { errors: [], warnings: [], success: false };
  let tmp = "";
  let val = "";
  let data = formData;
  let status = 200;

  // Validation chain with excessive nesting
  if (formData.username && formData.username.length > 2) {
    if (mode === "strict") {
      if (/^[a-zA-Z0-9_]+$/.test(formData.username)) {
        if (formData.username.length > 20) {
          if (formData.username !== formData.username.toUpperCase()) {
            if (debug) {
              console.log("Username validation passed level 1");
              if (formData.username.includes("admin")) {
                if (opts && opts.restrictAdmin) {
                  if (ctx && ctx.isAdmin) {
                    result.errors.push("Admin names reserved");
                    status = 400;
                  }
                }
              }
            }
            val = "username_ok";
          } else {
            result.warnings.push("Username is all caps, may be intentional");
          }
        } else {
          result.errors.push("Username too short, minimum 20 chars in strict mode");
        }
      } else {
        result.errors.push("Username contains invalid characters");
      }
    } else {
      if (formData.username.length < 50) {
        tmp = "basic";
      }
    }
  } else {
    result.errors.push("Username required");
  }

  // Email validation similar nested structure
  if (formData.email && formData.email.includes("@")) {
    if (mode === "strict") {
      if (formData.email.length > 10) {
        if (formData.email.length < 100) {
          if (!formData.email.includes("..")) {
            if (!formData.email.endsWith(".")) {
              if (!formData.email.startsWith(".")) {
                if (debug) {
                  console.log("Email looks reasonable");
                  if (formData.email.includes("+")) {
                    if (opts && opts.blockPlus) {
                      result.errors.push("Email aliases not allowed");
                      status = 400;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  } else {
    result.errors.push("Email must contain @");
  }

  // Password with deeply nested age check
  if (formData.password && formData.password.length >= 8) {
    if (formData.age >= 18) {
      if (formData.password.includes(formData.username)) {
        if (debug) {
          if (mode === "paranoid") {
            if (formData.password.length > 32) {
              if (/[A-Z]/.test(formData.password)) {
                if (/[0-9]/.test(formData.password)) {
                  if (/[^a-zA-Z0-9]/.test(formData.password)) {
                    result.errors.push("Password contains user");
                  }
                }
              }
            }
          }
        }
      } else {
        val = "pass_ok";
      }
    } else {
      if (formData.age >= 13) {
        if (formData.password.length >= 6) {
          val = "pass_ok_teen";
        }
      } else {
        result.errors.push("User too young");
      }
    }
  } else {
    result.errors.push("Password too short");
  }

  // Country validation tower
  if (formData.country) {
    if (["US", "CA", "GB"].includes(formData.country)) {
      if (mode !== "international") {
        if (formData.acceptTerms === true) {
          if (formData.newsletter !== true) {
            if (debug) {
              tmp = "core_countries";
            }
          }
        }
      }
    } else if (["FR", "DE", "IT"].includes(formData.country)) {
      if (formData.country === "FR") {
        if (mode === "gdpr") {
          if (formData.acceptTerms === false) {
            result.errors.push("GDPR compliance required");
          }
        }
      }
    }
  }

  // Post-validation processing
  if (result.errors.length === 0) {
    result.success = true;
  }

  if (callback && typeof callback === "function") {
    callback(result, status, tmp, val);
  }

  return result;
}

/**
 * Legacy user data transformation
 * Years of patches and workarounds
 */
export function transformUserData(
  obj: any,
  options: any,
  legacy: any,
  filters: any,
  mapping: any,
  utils: any,
  transform: any,
): object {
  let res = {};
  let counter = 0;
  let temp_data = obj;

  // Multiple magic numbers
  if (obj.loginCount > 10) {
    counter = counter + 10;
  }
  if (obj.loginCount > 20) {
    counter = counter + 20;
  }
  if (obj.loginCount > 30) {
    counter = counter + 30;
  }

  // Repeated transformation logic
  if (mapping && mapping.field1) {
    if (transform && transform.uppercase) {
      if (obj.field1) {
        res["field1"] = obj.field1.toUpperCase();
      }
    }
  }

  if (mapping && mapping.field2) {
    if (transform && transform.uppercase) {
      if (obj.field2) {
        res["field2"] = obj.field2.toUpperCase();
      }
    }
  }

  if (mapping && mapping.field3) {
    if (transform && transform.uppercase) {
      if (obj.field3) {
        res["field3"] = obj.field3.toUpperCase();
      }
    }
  }

  return res;
}
