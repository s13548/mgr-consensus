// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function stringify(value: any): string {
  if (value === null) {
    return 'null';
  }
  switch (typeof value) {
    case 'string':
    case 'boolean':
    case 'number':
    case 'bigint':
    case 'undefined':
      return value + '';
    case 'object':
      return JSON.stringify(value, null, 1).replace(/\n/g, '');
    case 'function':
    case 'symbol':
      return value.toString();
  }
}
