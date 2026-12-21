/* 개발용 모의 응답 (Apps Script JSONP 목록 응답을 흉내 냅니다) */
(function () {
  var src = document.currentScript && document.currentScript.src || '';
  var q = new URL(src, location.href).searchParams;
  var cb = q.get('callback');
  var data = {
    ok: true,
    count: 2,
    items: [
      { id: 'mock-1', ts: '2026-12-22T09:01:00+09:00', respondent: '2-5 오세진', anonymous: false, choice: 'C', criteria: ['ethics', 'listen'], reason: '회의록과 예산을 공개하겠다는 약속이 투명해 보였어요.', pledge: '강한 청년의회가 실제로 가능할지 궁금해요.' },
      { id: 'mock-2', ts: '2026-12-22T09:02:00+09:00', respondent: '익명', anonymous: true, choice: 'D', criteria: ['feasible', 'commit'], reason: '조례에 이미 근거가 있어 실현 가능성이 높아 보였습니다.', pledge: '평가 기준을 의원이 직접 만든다는 점이 좋아요.' }
    ]
  };
  if (cb) window[cb](data);
})();
