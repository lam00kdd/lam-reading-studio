function findJsonObjects(source) {
  const objects = [];
  let start = -1;
  let depth = 0;
  let inString = false;
  let escaped = false;
  let stringEnd = '"';

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === stringEnd && (stringEnd === '"' || isStructuralQuoteEnd(source, index))) inString = false;
      continue;
    }
    if ((char === '"' || char === '“' || char === '‘') && depth > 0) {
      inString = true;
      stringEnd = char === '“' ? '”' : char === '‘' ? '’' : '"';
      continue;
    }
    if (char === '{') {
      if (depth === 0) start = index;
      depth += 1;
    } else if (char === '}' && depth > 0) {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        objects.push(source.slice(start, index + 1));
        start = -1;
      }
    }
  }
  return objects;
}

function isStructuralQuoteEnd(source, index) {
  const next = source.slice(index + 1).match(/\S/)?.[0];
  return !next || ',:}]'.includes(next);
}

function normalizeSmartJsonQuotes(candidate) {
  let result = '';
  let inString = false;
  let escaped = false;
  let stringEnd = '"';

  for (let index = 0; index < candidate.length; index += 1) {
    const char = candidate[index];
    if (inString) {
      if (char === stringEnd && (stringEnd === '"' || isStructuralQuoteEnd(candidate, index))) {
        result += stringEnd === '"' ? char : '"';
        inString = false;
        continue;
      }
      result += char;
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      continue;
    }
    if (char === '“' || char === '‘') {
      inString = true;
      stringEnd = char === '“' ? '”' : '’';
      result += '"';
    } else if (char === '”' || char === '’') {
      result += '"';
    } else {
      result += char;
      if (char === '"') {
        inString = true;
        stringEnd = '"';
      }
    }
  }
  return result;
}

export function parsePastedJson(text) {
  const source = String(text || '').replace(/^\uFEFF/, '').trim();
  const candidates = [];
  const fences = /```(?:json)?\s*([\s\S]*?)```/ig;
  let match;
  while ((match = fences.exec(source))) candidates.push(match[1].trim());
  candidates.push(...findJsonObjects(source));
  candidates.push(source);

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) ?? JSON.parse(normalizeSmartJsonQuotes(candidate));
    } catch {
      try {
        return JSON.parse(normalizeSmartJsonQuotes(candidate));
      } catch {
        // Try another fenced or balanced JSON object from the copied response.
      }
    }
  }

  let message = 'Không tìm thấy JSON hợp lệ trong nội dung đã dán.';
  try {
    JSON.parse(source);
  } catch (error) {
    const detail = error?.message || '';
    const position = Number((detail.match(/position\s+(\d+)/i) || [])[1]);
    if (Number.isFinite(position)) {
      const before = source.slice(0, position);
      const line = before.split('\n').length;
      const column = position - before.lastIndexOf('\n');
      message = `JSON không hợp lệ tại dòng ${line}, cột ${column}: ${detail}`;
    } else if (detail) message = `JSON không hợp lệ: ${detail}`;
  }
  throw new Error(message);
}
