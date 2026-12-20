// Isolated implementation for the unvalidated LRP 1.0.0 candidate.
const knownRoot = new Set(['schemaVersion','pack','languages','levelSystems','contents','assets','extensions']);
const knownContent = new Set(['contentId','revision','languageId','levelRef','topicIds','title','description','illustrationPrompt','imageDescription','titleTranslations','segments','vocabulary','grammarNotes','provenance','review','assets','changeNote']);
const nonblank = value => typeof value === 'string' && value.trim().length > 0;
export function validatePack(pack) {
  const errors=[], warnings=[];
  const err=(code,message,contentId='')=>errors.push({code,message,contentId});
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) return {errors:[{code:'LRP-E-ROOT',message:'Tệp JSON phải chứa một object ở gốc.'}],warnings:[],items:[]};
  if (pack.schemaVersion !== '1.0.0') err('LRP-E-VERSION-UNSUPPORTED',`Phiên bản schema “${String(pack.schemaVersion ?? 'không có')}” chưa được hỗ trợ. Candidate này chỉ nhận 1.0.0.`);
  for (const key of Object.keys(pack)) if(!knownRoot.has(key)) warnings.push({code:'LRP-W-UNKNOWN-FIELD',message:`Trường gốc chưa biết: ${key}`});
  if(!pack.pack || !nonblank(pack.pack.packId) || !nonblank(pack.pack.packVersion) || !nonblank(pack.pack.title) || !pack.pack.provenance?.sourceType || !pack.pack.license?.licenseStatus) err('LRP-E-PACK','Thiếu trường pack bắt buộc (packId, packVersion, title, provenance.sourceType hoặc license.licenseStatus).');
  if(!Array.isArray(pack.languages)) err('LRP-E-STRUCTURE','Trường languages phải là mảng BCP 47.');
  if(!Array.isArray(pack.levelSystems)) err('LRP-E-STRUCTURE','Trường levelSystems phải là mảng.');
  if(!Array.isArray(pack.contents)||!pack.contents.length) err('LRP-E-STRUCTURE','Trường contents phải là mảng có ít nhất một bài.');
  const languages=new Set(Array.isArray(pack.languages)?pack.languages.filter(x=>nonblank(x)):[]), systems=new Map((Array.isArray(pack.levelSystems)?pack.levelSystems:[]).filter(x=>x&&typeof x==='object').map(x=>[x.levelSystemId,x.languageId]));
  for(const [index,system] of (Array.isArray(pack.levelSystems)?pack.levelSystems:[]).entries())if(!system||!nonblank(system.levelSystemId)||!nonblank(system.languageId)||!languages.has(system.languageId))err('LRP-E-LEVEL-SYSTEM',`Trường levelSystems[${index}] cần levelSystemId và languageId đã khai báo trong languages.`);
  const contentIds=new Set(), items=[];
  for(const c of (Array.isArray(pack.contents)?pack.contents:[])) {
    const id=c?.contentId||'(không có contentId)'; const before=errors.length;
    if(!c || typeof c!=='object') {err('LRP-E-CONTENT','Mục contents phải là object.',id);continue;}
    for(const key of Object.keys(c)) if(!knownContent.has(key)) warnings.push({code:'LRP-W-UNKNOWN-FIELD',message:`${id}: trường chưa biết “${key}”.`,contentId:id});
    if(!nonblank(c.contentId)||contentIds.has(c.contentId)) err('LRP-E-DUPLICATE-CONTENT-ID',`contentId bị thiếu hoặc trùng: ${id}.`,id); contentIds.add(c.contentId);
    if(!Number.isInteger(c.revision)||c.revision<1) err('LRP-E-CONTENT','Trường content.revision phải là số nguyên từ 1.',id);
    if(!nonblank(c.title)) err('LRP-E-CONTENT','Trường content.title bắt buộc.',id);
    if(!languages.has(c.languageId)) err('LRP-E-REFERENCE-DANGLING',`Trường content.languageId: ngôn ngữ “${c.languageId}” chưa khai báo.`,id);
    if(c.topicIds!==undefined&&(!Array.isArray(c.topicIds)||c.topicIds.some(x=>!nonblank(x))||new Set(c.topicIds).size!==c.topicIds.length))err('LRP-E-TOPIC',`Trường content.topicIds phải là mảng slug không rỗng và không trùng.`,id);
    if(c.illustrationPrompt!==undefined&&typeof c.illustrationPrompt!=='string')err('LRP-E-ILLUSTRATION-PROMPT','Trường content.illustrationPrompt phải là chuỗi tùy chọn.',id);
    if(c.levelRef && (systems.get(c.levelRef.levelSystemId)!==c.languageId || !nonblank(c.levelRef.levelId))) err('LRP-E-REFERENCE-DANGLING','Trường content.levelRef: hệ cấp độ không khai báo hoặc không khớp ngôn ngữ bài.',id);
    if(!c.provenance?.sourceType) err('LRP-E-CONTENT','Trường content.provenance.sourceType bắt buộc.',id);
    if(!c.review) err('LRP-E-CONTENT','Trường content.review bắt buộc.',id);
    if(!Array.isArray(c.segments)||!c.segments.length) err('LRP-E-CONTENT','Trường content.segments phải là mảng có ít nhất một đoạn.',id);
    if(c.review&&(!['not-validated','pass','fail'].includes(c.review.technicalStatus)||!['unreviewed','reviewed','needs-correction'].includes(c.review.contentStatus)||!['unknown','needs-review','cleared','restricted'].includes(c.review.rightsStatus))) err('LRP-E-REVIEW-ENUM','Trường content.review: technicalStatus, contentStatus hoặc rightsStatus thiếu/không thuộc enum candidate.',id);
    if(c.review) c.review.technicalStatus='not-validated'; // Never trust pack-claimed PASS.
    const segIds=new Set(), orders=new Set();
    for(const s of (Array.isArray(c.segments)?c.segments:[])) {
      if(!s||!nonblank(s.segmentId)||segIds.has(s.segmentId)) err('LRP-E-DUPLICATE-SEGMENT-ID',`segmentId thiếu hoặc trùng: ${s?.segmentId||'(trống)'}.`,id); segIds.add(s?.segmentId);
      if(!Number.isInteger(s?.order)||s.order<1||orders.has(s.order)) err('LRP-E-DUPLICATE-ORDER',`Thứ tự đoạn thiếu hoặc trùng: ${s?.order}.`,id); orders.add(s?.order);
      if(!nonblank(s?.text)) err('LRP-E-SEGMENT',`Trường segment ${s?.segmentId||s?.order||'?'} .text bắt buộc.`,id);
      if(s?.translations!==undefined&&!Array.isArray(s.translations))err('LRP-E-TRANSLATION',`Trường segment ${s?.segmentId||s?.order||'?'} .translations phải là mảng.`,id);
      for(const t of Array.isArray(s?.translations)?s.translations:[]) if(!t||!languages.has(t.targetLanguageId)) err('LRP-E-REFERENCE-DANGLING',`Trường segment ${s?.segmentId||s?.order||'?'} .translations[].targetLanguageId thiếu hoặc ngôn ngữ chưa khai báo.`,id);
      for(const t of Array.isArray(s?.translations)?s.translations:[]) if(!t||!nonblank(t.text)||!['unreviewed','reviewed','needs-correction'].includes(t.status)) err('LRP-E-TRANSLATION',`Trường segment ${s?.segmentId||s?.order||'?'} .translations[].text/status thiếu hoặc không hợp lệ.`,id);
      if(s?.annotations!==undefined&&!Array.isArray(s.annotations))err('LRP-E-ANNOTATION',`Trường segment ${s?.segmentId||s?.order||'?'} .annotations phải là mảng.`,id);
      for(const a of Array.isArray(s?.annotations)?s.annotations:[]) {
        if(!a||!['ipa','pinyin','furigana','romaji'].includes(a.type)||!['unreviewed','reviewed','needs-correction'].includes(a.status)||(!nonblank(a.text)&&!Array.isArray(a.spans))) err('LRP-E-ANNOTATION',`Trường segment ${s?.segmentId||s?.order||'?'} .annotations[]: cần type/status hợp lệ và text hoặc spans.`,id);
        for(const span of Array.isArray(a?.spans)?a.spans:[]) {
        const chars=Array.from((typeof s?.text==='string'?s.text:'').normalize('NFC')); const actual=span?chars.slice(span.start,span.end).join(''):'';
        if(!span||!Number.isInteger(span.start)||!Number.isInteger(span.end)||span.end<=span.start||actual!==span.surface) err('LRP-E-SPAN-INVALID',`Trường segment ${s?.segmentId||s?.order||'?'} .annotations[].spans[] không khớp start/end/surface/reading.`,id);
        }
      }
    }
    items.push({content:c,errorCount:errors.length-before});
  }
  const paths=new Set();
  if(pack.assets!==undefined&&!Array.isArray(pack.assets))err('LRP-E-ASSET','Trường assets phải là mảng.');
  for(const a of Array.isArray(pack.assets)?pack.assets:[]) if(!a||!['image','audio'].includes(a.kind)||!nonblank(a.assetId)||!nonblank(a.mimeType)||!nonblank(a.path))err('LRP-E-ASSET','Trường assets[] cần assetId, path, mimeType và kind image/audio.');
  for(const a of Array.isArray(pack.assets)?pack.assets:[]) {const path=String(a?.path||'').replaceAll('\\','/');if(path.startsWith('/')||/^[a-z]:/i.test(path)||path.split('/').includes('..')||paths.has(path))err('LRP-E-ASSET-PATH-UNSAFE',`Trường assets[].path không an toàn hoặc bị trùng: ${a?.path}.`);paths.add(path);}
  return {errors,warnings,items};
}

export function normalizeLevelMetadata(languageId, levelSystemId, levelId) {
  const systemByLanguage = {en:'CEFR','zh-Hans':'HSK',ja:'JLPT',vi:'KNLTV-DNNN'};
  const explicitSystem = String(levelSystemId ?? '').trim();
  const preserveFoundation = explicitSystem === 'LAM-FOUNDATION';
  const canonicalSystem = preserveFoundation
    ? explicitSystem
    : (systemByLanguage[languageId] || explicitSystem || 'Custom');
  let canonicalId = String(levelId ?? '').trim().replace(/\\s+/g, ' ');
  if (preserveFoundation) {
    // Keep the pack's L0 identifier as declared, across all four languages.
  } else if (languageId === 'en') {
    canonicalId = canonicalId.replace(/^CEFR\\s*[·:–-]?\\s*/i, '').toUpperCase();
  } else if (languageId === 'zh-Hans') {
    const match = canonicalId.match(/^(?:HSK\\s*)?([1-6])$/i);
    if (match) canonicalId = `HSK ${match[1]}`;
  } else if (languageId === 'ja') {
    const match = canonicalId.match(/^(?:JLPT\\s*)?N?([1-5])$/i);
    if (match) canonicalId = `N${match[1]}`;
  } else if (languageId === 'vi') {
    canonicalId = canonicalId.replace(/^LAM-VI-READING\\s*[·:–-]\\s*/i, '').replace(/^Bậc\\s*/i, '').replace(/^L(?=\\d)/i, '');
    const match = canonicalId.match(/^([1-6])$/);
    if (match) canonicalId = `Bậc ${match[1]}`;
  }
  return { levelSystemId: canonicalSystem, levelId: canonicalId || String(levelId ?? '').trim() };
}

export function packToLessons(pack) {
  return pack.contents.map(c=>{const level=normalizeLevelMetadata(c.languageId,c.levelRef?.levelSystemId||pack.levelSystems.find(x=>x?.languageId===c.languageId)?.levelSystemId||'Custom',c.levelRef?.levelId||c.levelRef?.label||'—');return {contentId:c.contentId,revision:c.revision,languageId:c.languageId,title:c.title,levelSystem:level.levelSystemId,levelId:level.levelId,topicIds:c.topicIds||[],topicLabels:(c.topicIds||[]).map(x=>x.replaceAll('-',' ')),description:c.description||c.segments.map(x=>x.text).join(' ').slice(0,110),illustrationPrompt:c.illustrationPrompt||c.imageDescription||'',provenance:c.provenance?.sourceDescription||c.provenance?.sourceType||'Imported LRP',userCreated:true,technicalStatus:'not-validated',review:c.review?.contentStatus||'unreviewed',rights:c.review?.rightsStatus||'unknown',segments:[...c.segments].sort((a,b)=>a.order-b.order)}});
}