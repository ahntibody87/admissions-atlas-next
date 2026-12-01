'use strict';
const school = document.querySelector('#school');
const track = document.querySelector('#track');
const query = document.querySelector('#query');
const statusLine = document.querySelector('#status');
const results = document.querySelector('#results');
const sources = document.querySelector('#sources');
const years = [2025, 2024, 2023];
let dataset;
function element(tag, text) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  return el;
}
function changeSchool() {
  const entry = dataset[school.value];
  track.replaceChildren(new Option('전체 전형', ''));
  for (const name of Object.keys(entry.tracks)) track.add(new Option(name, name));
  query.value = '';
  sources.replaceChildren();
  if (!entry.code) {
    render();
    return;
  }
  sources.append('출처  대입정보포털 어디가');
  for (const year of years) {
    const link = element('a', year + '학년도');
    link.href = 'https://www.adiga.kr/ucp/uvt/uni/univDetailSelection.do?menuId=PCUVTINF2000&searchSyr=' + (year + 1) + '&unvCd=' + entry.code;
    sources.append(link);
  }
  render();
}
function render() {
  results.replaceChildren();
  let count = 0;
  const keyword = query.value.replace(/\s/g, '');
  for (const [name, rows] of Object.entries(dataset[school.value].tracks)) {
    if (track.value && name !== track.value) continue;
    const matches = rows.filter(row => row[0].replace(/\s/g, '').includes(keyword));
    if (!matches.length) continue;
    const title = element('h2', name);
    const table = element('table');
    table.className = 'subject-table';
    table.setAttribute('aria-label', school.value + ' ' + name + ' 등급컷');
    const head = table.createTHead().insertRow();
    for (const label of ['모집단위', ...years]) {
      const th = element('th', label);
      th.scope = 'col';
      head.append(th);
    }
    const body = table.createTBody();
    for (const [dept, ...values] of matches) {
      const row = body.insertRow();
      const th = element('th', dept);
      th.scope = 'row';
      row.append(th);
      for (const value of values) {
        const cell = row.insertCell();
        if (value) {
          cell.append(value[0].toFixed(2), element('small', value[1] + '%컷'));
        } else {
          cell.textContent = '—';
          cell.className = 'empty';
        }
      }
    }
    const wrap = element('div');
    wrap.className = 'subject-table-wrap';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', name + ' 결과표');
    wrap.append(table);
    results.append(title, wrap);
    count += matches.length;
  }
  statusLine.textContent = count ? school.value + ' · 전형별 모집단위 ' + count + '건' : '해당하는 모집단위가 없습니다.';
}
async function start() {
  try {
    const response = await fetch('cuts.json?v=20261201-3');
    if (!response.ok) throw new Error('data');
    dataset = await response.json();
    if (!Object.keys(dataset).length) {
      statusLine.textContent = '공개 자료를 준비하고 있습니다.';
      for (const control of [school, track, query]) control.disabled = true;
      return;
    }
    for (const name of Object.keys(dataset).sort((a,b) => a.localeCompare(b,'ko'))) school.add(new Option(name, name));
    if (dataset['서울대']) school.value = '서울대';
    school.addEventListener('change', changeSchool);
    track.addEventListener('change', render);
    query.addEventListener('input', render);
    changeSchool();
  } catch {
    statusLine.textContent = '등급컷 자료를 불러오지 못했습니다. 페이지를 새로고침해 주세요.';
  }
}
start();