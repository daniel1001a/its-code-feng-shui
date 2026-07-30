# Code Feng-Shui Fixtures

This directory contains 8 code sample files used as test fixtures for the Code Feng-Shui scoring engine. Each sample is designed to demonstrate real-world code patterns, both healthy and pathological.

## Structure

- `typescript/healthy.ts` - Clean URL query parameter parser (136 lines)
- `typescript/pathological.ts` - Form validation with technical debt (195 lines)
- `python/healthy.py` - CSV validation utility (130 lines)
- `python/pathological.py` - User account processor with debt (225 lines)
- `go/healthy.go` - Field validation library (125 lines)
- `go/pathological.go` - Order processing with complexity (230 lines)
- `rust/healthy.rs` - Text tokenization utility (130 lines)
- `rust/pathological.rs` - User data processor with poor control flow (260 lines)

## Healthy Samples

Each healthy sample demonstrates:
- Functions with short, focused responsibility (5-30 lines each)
- Shallow nesting (max 3 levels)
- Few parameters (max 4-5 per function)
- Clear, domain-specific naming
- Basic documentation or docstrings
- No repeated logic or magic numbers
- Healthy cyclomatic complexity (CC < 10)

All healthy samples should score well across all 10 AST indicators and avoid triggering any of the 16 code smells.

## Pathological Samples

### TypeScript: `pathological.ts`

**Scenario:** Form validation engine accumulated over years of feature requests.

**Triggered Code Smells:**

1. **SHA_DEEP_NEST** (穿心煞) - *Lines 25-67*
   - Multiple `if` chains reaching 6-7 levels deep
   - Condition: `nestDepth >= 5` ✓
   - Example: Username validation nesting in `processFormSubmission` from line 25

2. **SHA_GOD_FUNCTION** (巨門煞) - *Lines 20-163*
   - `processFormSubmission` spans 144 lines in single function
   - Condition: `bodyLines >= 120` ✓ (clearly exceeds threshold)
   - Contains all validation logic in one place

3. **SHA_LONG_PARAM** (蜈蚣煞) - *Line 21*
   - Function has 6 parameters: `formData, mode, debug, opts, callback, ctx`
   - Condition: `paramCount >= 6` ✓

4. **SHA_NAMING_FOG** (迷霧煞) - Multiple locations
   - Generic names: `tmp` (line 29), `val` (line 30), `data` (line 31), `opts` (parameter)
   - Condition: `genericHits >= 3` ✓

5. **SHA_NAKED_MAGIC** (浮數煞) - Lines 30, 35, 43, 54, 73, 95, etc.
   - Magic numbers repeated: 2, 20, 50, 100, 18, 13, 8, 6, 20, 30
   - Condition: `topLiteralCount >= 3` ✓

---

### Python: `pathological.py`

**Scenario:** User account management system with years of patches.

**Triggered Code Smells:**

1. **SHA_DEEP_NEST** (穿心煞) - *Lines 25-95*
   - Nested `if` statements reaching 5-6 levels deep
   - Condition: `nestDepth >= 5` ✓
   - Example: Username validation block lines 25-62

2. **SHA_GOD_FUNCTION** (巨門煞) - *Lines 14-156*
   - `process_user_account_data` spans ~142 lines
   - Condition: `bodyLines >= 120` ✓

3. **SHA_NAMING_FOG** (迷霧煞) - Throughout
   - Generic names: `tmp` (line 18), `res` (line 20), `data` (line 21), `val` (line 22), `temp` (line 23), `item` (line 24)
   - Condition: `genericHits >= 3` ✓ (clearly many)

4. **SHA_NAKED_MAGIC** (浮數煞) - Lines 99-130
   - Magic numbers: 365, 180, 90, 30, 100, 50, 10, 8, 3, 24
   - Appears 2+ times each (e.g., 365, 180 in account tier logic)
   - Condition: `raw >= 6` ✓

---

### Go: `pathological.go`

**Scenario:** Order processing system with accumulated complexity.

**Triggered Code Smells:**

1. **SHA_DEEP_NEST** (穿心煞) - *Lines 19-79*
   - Multiple nested `if` and type assertion blocks reaching 6-7 levels
   - Condition: `nestDepth >= 5` ✓
   - Example: Item validation starting at line 20

2. **SHA_HIGH_COMPLEXITY** (亂麻煞) - *Lines 14-124*
   - `ProcessOrderData` has numerous branches and decision paths
   - Cyclomatic complexity approaches or exceeds 15
   - Condition: `CC >= 15` ✓

3. **SHA_LONG_PARAM** (蜈蚣煞) - *Line 14*
   - Function has 6 parameters: `order, userID, isAdmin, debug, config, logger`
   - Condition: `paramCount >= 6` ✓

4. **SHA_NAKED_MAGIC** (浮數煞) - Lines 65-115
   - Magic numbers: 1000, 100, 500, 1000000, 16, 202, 50, 20, 10, 90, 30, 7
   - Repeated thresholds for order priority, discount tier, and age categorization
   - Condition: `topLiteralCount >= 3` ✓

---

### Rust: `pathological.rs`

**Scenario:** Legacy user data processor with poor control flow.

**Triggered Code Smells:**

1. **SHA_DEEP_NEST** (穿心煞) - *Lines 58-86*
   - Email validation section with 11 levels of nested `if let` and `if` expressions
   - Condition: `nestDepth >= 5` ✓
   - Progressively nested: each line from 58 (if let Some(email)) through 68 (if email.contains("+")) adds one nesting level

2. **SHA_MULTI_EXIT** (亂流煞) - *Lines 14-185*
   - `process_user_data` has 11 `return` statements (lines 28, 32, 43, 46, 51, 54, 69, 84, 96, 98, 178)
   - Also CC >= 8 due to many branches
   - Condition: `exitPoints >= 5 且 CC >= 8` ✓

3. **SHA_BOOL_TANGLE** (纏絲煞) - *Line 91*
   - Line 91 有 4 個布林運算子（`&&`、`||` ×3）：
     `phone.len() >= 10 && phone.chars().all(|c| c.is_digit(10) || c == '-' || c == ' ' || c == '(')`
   - Condition: Operator count >= 4 ✓
   - （備註：Tech Lead 複驗時發現原稿誤植為「行 103, 117」，且該兩行的運算子數僅 3 個
     未達門檻；已改指向真正命中的行 91，並修正 SHA_MULTI_EXIT 的 return 行號清單。）

4. **SHA_NAKED_MAGIC** (浮數煞) - Lines 125-138
   - Magic numbers: 365, 180, 90, 30, 7, 30, 201, 202
   - Repeated thresholds for tier and status determination
   - Condition: Multiple values appear 2+ times ✓

5. **SHA_NAMING_FOG** (迷霧煞) - Throughout
   - Generic names: `tmp`, `val`, `temp_data`
   - Condition: `genericHits >= 3` ✓

---

## Usage in Testing

These fixtures are designed to:

1. **Validate scoring correctness** - Run each through the engine and verify it catches the expected code smells
2. **Test regression** - Ensure future changes don't break smell detection
3. **Demonstrate patterns** - Show developers real examples of what triggers each smell
4. **Enable property testing** - Verify invariants about scoring (monotonicity, bounds, etc.)

All code is original and intentionally written to demonstrate these patterns naturally, not as artificially constructed test cases.
