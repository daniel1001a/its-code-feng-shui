/**
 * URL Query Parameter Parser
 * A lightweight utility for parsing and manipulating query strings.
 */

export interface ParsedQuery {
  readonly [key: string]: string | string[];
}

/**
 * Parses a query string into a structured object.
 * @param queryString - The query string to parse (e.g., "foo=1&bar=2&bar=3")
 * @returns An object mapping parameter names to values or arrays of values
 */
export function parseQuery(queryString: string): ParsedQuery {
  if (!queryString) {
    return {};
  }

  const result: { [key: string]: string | string[] } = {};
  const params = queryString.split('&');

  for (const param of params) {
    const [rawKey, rawValue] = param.split('=');
    if (!rawKey) continue;

    const key = decodeURIComponent(rawKey);
    const value = rawValue ? decodeURIComponent(rawValue) : '';

    if (key in result) {
      const existing = result[key];
      result[key] = Array.isArray(existing) ? [...existing, value] : [existing, value];
    } else {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Builds a query string from an object.
 * @param params - The parameters to encode
 * @returns A query string suitable for use in a URL
 */
export function buildQuery(params: ParsedQuery): string {
  const pairs: string[] = [];

  for (const [key, value] of Object.entries(params)) {
    const encodedKey = encodeURIComponent(key);
    if (Array.isArray(value)) {
      for (const v of value) {
        pairs.push(`${encodedKey}=${encodeURIComponent(v)}`);
      }
    } else {
      pairs.push(`${encodedKey}=${encodeURIComponent(value)}`);
    }
  }

  return pairs.join('&');
}

/**
 * Merges two query parameter objects.
 * @param first - The base parameters
 * @param second - The parameters to merge in
 * @returns A new object with merged parameters
 */
export function mergeQueries(first: ParsedQuery, second: ParsedQuery): ParsedQuery {
  const result = { ...first };

  for (const [key, value] of Object.entries(second)) {
    result[key] = value;
  }

  return result;
}

/**
 * Filters query parameters based on a predicate.
 * @param params - The parameters to filter
 * @param predicate - A function that returns true for parameters to keep
 * @returns A new filtered object
 */
export function filterQuery(
  params: ParsedQuery,
  predicate: (key: string, value: string | string[]) => boolean,
): ParsedQuery {
  const result: { [key: string]: string | string[] } = {};

  for (const [key, value] of Object.entries(params)) {
    if (predicate(key, value)) {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Retrieves a single parameter value, always as a string.
 * @param params - The parsed parameters
 * @param key - The parameter name
 * @param defaultValue - A value to return if the key is not found
 * @returns The parameter value or default
 */
export function getSingleValue(
  params: ParsedQuery,
  key: string,
  defaultValue: string = '',
): string {
  const value = params[key];
  if (!value) return defaultValue;
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Retrieves all values for a parameter, always as an array.
 * @param params - The parsed parameters
 * @param key - The parameter name
 * @returns An array of parameter values, never null
 */
export function getMultiValues(params: ParsedQuery, key: string): string[] {
  const value = params[key];
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}
