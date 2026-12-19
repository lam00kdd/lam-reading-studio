import {validatePack, packToLessons} from './lrp-validator.js';

export async function loadBaseLibrary(existingLessons = []) {
  const existingIds = new Set(existingLessons.map(item => item.contentId));
  const lessons = [];
  const messages = [];
  const manifestUrl = new URL('./content-packs/manifest.json', import.meta.url);
  const manifestResponse = await fetch(manifestUrl);
  if (!manifestResponse.ok) throw new Error(`Không tải được manifest học liệu nền (${manifestResponse.status}).`);
  const manifest = await manifestResponse.json();
  if (manifest.schemaVersion !== '1.0.0' || !Array.isArray(manifest.packs)) {
    throw new Error('Manifest học liệu nền không đúng cấu trúc hoặc phiên bản 1.0.0.');
  }

  for (const entry of manifest.packs) {
    if (!entry?.packId || typeof entry.file !== 'string' || entry.file.includes('..')) {
      messages.push('Bỏ qua một mục manifest không hợp lệ.');
      continue;
    }
    const packUrl = new URL(entry.file, manifestUrl);
    if (packUrl.origin !== manifestUrl.origin || !packUrl.pathname.startsWith(new URL('./', manifestUrl).pathname)) {
      messages.push(`Bỏ qua gói “${entry.packId}”: đường dẫn tệp không an toàn.`);
      continue;
    }

    try {
      const response = await fetch(packUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const pack = await response.json();
      const report = validatePack(pack);
      if (report.errors.length) {
        messages.push(`Không nạp gói “${entry.packId}”: ${report.errors.map(error => `${error.contentId ? `${error.contentId}: ` : ''}${error.message}`).join(' ')}`);
        continue;
      }

      const conflicts = pack.contents.filter(content => existingIds.has(content.contentId)).map(content => content.contentId);
      const uniqueContents = pack.contents.filter(content => !existingIds.has(content.contentId));
      if (conflicts.length) {
        messages.push(`Gói “${entry.packId}”: bỏ qua ${conflicts.length} bài có ID trùng (${conflicts.join(', ')}). Đổi contentId trong gói nền nếu muốn hiển thị các bài này; dữ liệu hiện có được giữ nguyên.`);
      }
      lessons.push(...packToLessons({...pack, contents: uniqueContents}));
      uniqueContents.forEach(content => existingIds.add(content.contentId));
    } catch (error) {
      messages.push(`Không nạp được gói “${entry.packId}”: ${error.message}`);
    }
  }

  return {lessons, messages};
}
