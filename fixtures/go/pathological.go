package processor

import (
	"fmt"
	"regexp"
	"strings"
)

// ProcessOrderData handles order processing with deep nesting and complexity
func ProcessOrderData(
	order map[string]interface{},
	userID string,
	isAdmin bool,
	debug bool,
	config map[string]interface{},
	logger interface{},
) (map[string]interface{}, error) {
	result := make(map[string]interface{})
	status := 200
	tmp := ""
	data := order
	val := ""

	// Deep nesting level 1
	if order != nil {
		if items, exists := order["items"]; exists {
			if itemList, ok := items.([]interface{}); ok {
				if len(itemList) > 0 {
					// Level 2
					if config != nil {
						if enableValidation, ok := config["validation"]; ok {
							if enable, ok := enableValidation.(bool); ok && enable {
								// Level 3
								for _, item := range itemList {
									if itemMap, ok := item.(map[string]interface{}); ok {
										if qty, ok := itemMap["quantity"]; ok {
											if quantity, ok := qty.(int); ok {
												// Level 4
												if quantity > 0 {
													if quantity <= 1000 {
														// Level 5
														if price, ok := itemMap["price"]; ok {
															if priceVal, ok := price.(float64); ok {
																// Level 6
																if priceVal > 0 {
																	if isAdmin || userID != "" {
																		if debug {
																			fmt.Println("Item validated")
																			val = "ok"
																		} else {
																			if quantity > 100 {
																				if quantity > 500 {
																					tmp = "bulk_order"
																					status = 202
																				}
																			}
																		}
																	}
																}
															}
														}
													}
												}
											}
										}
									}
								}
							}
						}
					}
				}
			}
		}

		// Level 1 branch 2: Customer validation
		if customer, exists := order["customer"]; exists {
			if custMap, ok := customer.(map[string]interface{}); ok {
				if name, ok := custMap["name"]; ok {
					if nameStr, ok := name.(string); ok {
						if len(nameStr) > 0 {
							if len(nameStr) <= 100 {
								if !strings.Contains(nameStr, "@") {
									if len(nameStr) > 2 {
										if isAdmin {
											if config != nil {
												if strictMode, ok := config["strict_names"]; ok {
													if strict, ok := strictMode.(bool); ok && strict {
														if !strings.Contains(nameStr, "test") {
															result["customer"] = nameStr
														}
													}
												}
											}
										}
									}
								}
							}
						}
					}
				}

				// Email validation
				if email, ok := custMap["email"]; ok {
					if emailStr, ok := email.(string); ok {
						if strings.Contains(emailStr, "@") {
							if strings.Contains(emailStr, ".") {
								if len(emailStr) > 5 {
									if len(emailStr) < 100 {
										if !strings.HasSuffix(emailStr, ".") {
											result["email"] = emailStr
										}
									}
								}
							}
						}
					}
				}
			}
		}

		// Payment processing
		if payment, exists := order["payment"]; exists {
			if payMap, ok := payment.(map[string]interface{}); ok {
				if amount, ok := payMap["amount"]; ok {
					if amountVal, ok := amount.(float64); ok {
						if amountVal > 0 {
							if amountVal < 1000000 {
								if method, ok := payMap["method"]; ok {
									if methodStr, ok := method.(string); ok {
										if methodStr == "credit_card" || methodStr == "paypal" || methodStr == "bank_transfer" {
											if methodStr == "credit_card" {
												if cardNum, ok := payMap["card_number"]; ok {
													if card, ok := cardNum.(string); ok {
														if len(card) == 16 {
															result["payment_status"] = "validated"
														}
													}
												}
											}
										}
									}
								}
							}
						}
					}
				}
			}
		}
	}

	// Magic numbers repeated throughout
	if order != nil {
		if priority, ok := order["priority"]; ok {
			if p, ok := priority.(int); ok {
				if p == 1 {
					data["level"] = "urgent"
				} else if p == 5 {
					data["level"] = "normal"
				} else if p == 10 {
					data["level"] = "low"
				}
			}
		}

		if discount, ok := order["discount"]; ok {
			if d, ok := discount.(int); ok {
				if d >= 50 {
					data["discount_tier"] = "vip"
				} else if d >= 20 {
					data["discount_tier"] = "member"
				} else if d >= 10 {
					data["discount_tier"] = "basic"
				}
			}
		}

		if orderAge, ok := order["days_old"]; ok {
			if age, ok := orderAge.(int); ok {
				if age > 90 {
					data["status"] = "stale"
				} else if age > 30 {
					data["status"] = "aging"
				} else if age > 7 {
					data["status"] = "pending"
				}
			}
		}
	}

	return result, nil
}

// ValidateOrderWithRegex applies multiple regex patterns
func ValidateOrderWithRegex(
	order map[string]interface{},
	regexPatterns map[string]string,
	flags map[string]bool,
	options map[string]interface{},
) bool {
	tmp := ""
	res := false
	data := ""

	if orderID, ok := order["id"]; ok {
		if id, ok := orderID.(string); ok {
			if pattern, ok := regexPatterns["order_id"]; ok {
				if matched, err := regexp.MatchString(pattern, id); err == nil && matched {
					tmp = id
					res = true
				}
			}
		}
	}

	if trackingNum, ok := order["tracking"]; ok {
		if tracking, ok := trackingNum.(string); ok {
			if pattern, ok := regexPatterns["tracking"]; ok {
				if matched, err := regexp.MatchString(pattern, tracking); err == nil && matched {
					data = tracking
				}
			}
		}
	}

	if shipTo, ok := order["ship_address"]; ok {
		if addr, ok := shipTo.(string); ok {
			if pattern, ok := regexPatterns["address"]; ok {
				if matched, err := regexp.MatchString(pattern, addr); err == nil && matched {
					res = true
				}
			}
		}
	}

	return res && tmp != "" && data != ""
}
