const categories = [
  ['cuts', '주요대학 수시 등급컷', /^internal\/archive\/cuts\//],
  ['subjects', '대학별 권장과목', /^internal\/(?:archive\/subjects\/|assets\/subjects(?:[-.]))/],
  ['grades', '수시 내신 설계', /^internal\/(?:grades\/|assets\/(?:grades[.-]|grade-|semester-))/],
  ['regular', '정시 성적 분석', /^internal\/(?:regular\/|assets\/regular[.-])/],
  ['analysis', '대학별 전형 분석', /^(?:data\.js$|internal\/(?:analysis\/|assets\/(?:universities\/|university-analysis\.|analysis\.|konkuk-data\.)))/],
  ['simulation', '원서 접수 시뮬레이션', /^internal\/simulation\//],
  ['archive', '입시 자료', /^internal\/archive\//],
  ['goals', '목표 설계', /^internal\/goals\//]
];

function contentLines(patch, sign) {
  return patch.split('\n').filter(line => line.startsWith(sign)).map(line => line.slice(1))
    .join(' ').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(link|meta)\b[^>]*>/gi, '').replace(/\?v=[\w.-]+/g, '')
    .replace(/\s(?:class|style)="[^"]*"/g, '').replace(/\s+/g, ' ').trim();
}

export function changedMenus(files) {
  const keys = new Set();
  for (const file of files) {
    for (const path of [file.filename, file.previous_filename].filter(Boolean)) {
      if (path === 'app.js') {
        // The four menu landing pages currently live alongside the home renderer.
        for (const match of (file.patch || '').matchAll(/^[+-]\s*function (archive|goals|analysis|simulation|renderUniversities)\(/gm)) {
          keys.add(match[1] === 'renderUniversities' ? 'analysis' : match[1]);
        }
        continue;
      }
      if (!/\.(?:html|m?js|json|csv|pdf|xlsx?)$/i.test(path)) continue;
      if (path.endsWith('.html') && file.status === 'modified' && file.patch &&
          contentLines(file.patch, '+') === contentLines(file.patch, '-')) continue;
      const category = categories.find(([, , pattern]) => pattern.test(path));
      if (category) keys.add(category[0]);
    }
  }
  return categories.filter(([key]) => keys.has(key)).map(([key, name]) => ({key, title: name + ' 업데이트'}));
}
