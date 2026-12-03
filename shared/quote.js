/* QARKO STUDIO — 30-second quote dialog
 * Static hosting: no lead leaves the browser until the visitor presses
 * "견적 내용 복사 후 카톡으로 보내기" or "메일로 보내기" (mailto).
 * The estimate is computed here from the published package prices, never
 * stored. Two moments are counted separately so the funnel stays readable:
 * quote_submit when the estimate appears, contact_click when the visitor
 * actually opens the Kakao channel or the mail app. */

(function () {
  "use strict";

  /* ---- clipboard + Kakao shortcut --------------------------------------
     Shared by the first-screen CTA and the dialog result. The copy runs inside
     the tap itself, so the Kakao link can still open in the same gesture. */

  function copyFallback(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function copySummary(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return copyFallback(text); }
      );
    }
    return Promise.resolve(copyFallback(text));
  }

  var KAKAO_TEMPLATE = [
    "[QARKO STUDIO 상담 문의]",
    "- 기존 URL: ",
    "- 희망 납기: ",
    "- 만들고 싶은 것: "
  ].join("\n");

  var KAKAO_HINT_DEFAULT = "누르면 보낼 내용이 복사되고 카카오톡이 열립니다. 기존 URL과 희망 납기만 붙여넣어 보내 주세요.";

  /* Direct Kakao CTA: copy a three-line request, then let the link open the
     channel. href stays in the markup, so a blocked popup still lands there. */
  var shortcuts = document.querySelectorAll("[data-kakao-send]");
  Array.prototype.forEach.call(shortcuts, function (link) {
    var hintId = link.getAttribute("data-kakao-hint");
    var hint = hintId ? document.getElementById(hintId) : null;
    link.addEventListener("click", function () {
      copySummary(KAKAO_TEMPLATE).then(function (ok) {
        if (!hint) return;
        hint.textContent = ok
          ? "보낼 내용을 복사했습니다. 카카오톡 대화창에 붙여넣고 기존 URL과 희망 납기만 채워 보내 주세요."
          : KAKAO_HINT_DEFAULT;
        hint.classList.toggle("is-ok", ok);
      });
    });
  });

  var dialog = document.getElementById("quote");
  if (!dialog) return;

  var form = document.getElementById("quote-form");
  var amountEl = document.getElementById("result-amount");
  var rowsEl = document.getElementById("result-rows");
  var noteEl = document.getElementById("result-note");
  var mailEl = document.getElementById("result-mail");
  var copyEl = document.getElementById("result-copy");
  var kakaoEl = document.getElementById("result-kakao");
  var statusEl = document.getElementById("result-status");
  var backEl = document.getElementById("result-back");
  var contactEl = document.getElementById("q-contact");
  var timelineEl = document.getElementById("q-timeline");
  var noteInput = document.getElementById("q-note");
  var MAILTO = "jsy41543665@gmail.com";
  var lastFocus = null;

  function track(name, params) {
    if (window.qarko && typeof window.qarko.track === "function") {
      window.qarko.track(name, params);
    }
  }

  /* Which block the visitor pressed, so a click can be attributed to the first
     screen, the closing band, or the header without extra markup per page. */
  function surfaceOf(el) {
    if (!el || !el.closest) return "inline";
    if (el.closest(".hero")) return "hero";
    if (el.closest(".page-hero")) return "page_hero";
    if (el.closest(".cta-band")) return "cta_band";
    if (el.closest(".site-head")) return "header";
    if (el.closest(".site-foot")) return "footer";
    return "inline";
  }

  var PROJECT_LABEL = {
    "3d": "3D 인터랙티브 웹",
    landing: "랜딩페이지",
    corporate: "기업·브랜드 사이트",
    renewal: "리뉴얼"
  };
  var BUDGET_LABEL = {
    b1: "100만 이하",
    b2: "100~300만",
    b3: "300~1,000만",
    b4: "1,000만 이상"
  };
  var TIMELINE_LABEL = {
    t1: "2주 내",
    t2: "1개월 내",
    t3: "2개월 내",
    t4: "미정 · 상담 후 결정"
  };

  /* [min, max, daysMin, daysMax, fastEnough, note] */
  var TABLE = {
    "3d": {
      b1: [749000, 940000, 14, 14, true,
        "선택하신 예산에 맞춰 ‘반응형 홈페이지(299,000원부터) + 3D 히어로 1개 씬(+450,000원)’ 조합을 제안드립니다."],
      b2: [2500000, 3000000, 28, 28, false,
        "3D 히어로 1개 씬이 들어간 원페이지 구성입니다."],
      b3: [3000000, 5000000, 35, 42, false,
        "3D 씬 2~3개와 스크롤 내러티브까지 확장하는 구간입니다."],
      b4: [5000000, 9900000, 42, 56, false,
        "다중 씬·인터랙티브 스토리텔링과 성능 최적화까지 포함하는 구간입니다."]
    },
    landing: {
      b1: [299000, 490000, 10, 10, true,
        "STANDARD~DELUXE 패키지 범위입니다."],
      b2: [490000, 990000, 14, 14, true,
        "관리자·다국어·CMS 중 필요한 기능을 고르는 구간입니다."],
      b3: [990000, 1440000, 17, 17, false,
        "PREMIUM 패키지에 3D 히어로 1개 씬을 더한 구성까지 가능합니다."],
      b4: [1440000, 2500000, 28, 28, false,
        "3D 스크롤 내러티브가 들어간 원페이지까지 확장하는 구간입니다."]
    },
    corporate: {
      b1: [299000, 590000, 14, 14, true,
        "STANDARD 패키지와 기본 페이지 확장 구간입니다."],
      b2: [490000, 990000, 14, 14, true,
        "DELUXE~PREMIUM 패키지 범위입니다."],
      b3: [990000, 1740000, 21, 21, false,
        "PREMIUM에 3D 히어로와 씬 1개를 더한 구성까지 가능합니다."],
      b4: [1740000, 3000000, 42, 42, false,
        "다국어·CMS·결제 연동과 3D 연출을 함께 넣는 구간입니다."]
    },
    renewal: {
      b1: [299000, 490000, 10, 10, true,
        "랜딩 1~2장 규모의 리뉴얼 범위입니다."],
      b2: [490000, 990000, 14, 14, true,
        "정보 구조와 디자인 시스템을 다시 잡는 범위입니다."],
      b3: [990000, 1740000, 21, 21, false,
        "페이지 재구축과 스크롤 연출, 성능 개선을 함께 진행하는 구간입니다."],
      b4: [1740000, 3000000, 42, 42, false,
        "사이트 전체 재구축에 CMS·다국어·3D를 더하는 구간입니다."]
    }
  };

  function won(n) {
    return n.toLocaleString("ko-KR");
  }

  function rangeText(min, max) {
    if (max >= 1000000) {
      return Math.round(min / 10000) + "만~" + Math.round(max / 10000) + "만 원";
    }
    return won(min) + "~" + won(max) + "원";
  }

  function daysText(a, b) {
    if (a === b) return a >= 28 ? Math.round(a / 7) + "주" : a + "일";
    var fmt = function (d) { return d >= 28 ? Math.round(d / 7) + "주" : d + "일"; };
    return fmt(a) + "~" + fmt(b);
  }

  function checkedValue(name) {
    var input = form.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : "";
  }

  function setError(field, on, message) {
    var box = form.querySelector('.q-error[data-error-for="' + field + '"]');
    if (box) {
      box.classList.toggle("is-on", on);
      if (on && message) box.textContent = message;
    }
    if (field === "contact" || field === "timeline") {
      var el = field === "contact" ? contactEl : timelineEl;
      el.classList.toggle("is-invalid", on);
      if (on) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    }
  }

  function collect() {
    var data = {
      project: checkedValue("project"),
      budget: checkedValue("budget"),
      timeline: timelineEl.value,
      contact: contactEl.value.trim(),
      note: noteInput.value.trim()
    };
    var first = null;

    setError("project", !data.project);
    setError("budget", !data.budget);

    var timelineOk = Boolean(data.timeline);
    setError("timeline", !timelineOk);
    if (!timelineOk && !first) first = timelineEl;

    var contactOk = false;
    var contactMessage = "회신받을 이메일이나 카카오톡 ID를 적어 주세요.";
    if (data.contact) {
      if (data.contact.indexOf("@") > -1) {
        contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.contact);
        if (!contactOk) contactMessage = "이메일 형식을 확인해 주세요. (예: hello@example.com)";
      } else {
        contactOk = data.contact.length >= 3;
        if (!contactOk) contactMessage = "카카오톡 ID는 3자 이상으로 적어 주세요.";
      }
    }
    setError("contact", !contactOk, contactMessage);
    if (!contactOk && !first) first = contactEl;

    if (!data.project) {
      first = form.querySelector('input[name="project"]');
    } else if (!data.budget && !first) {
      first = form.querySelector('input[name="budget"]');
    }

    if (!data.project || !data.budget || !timelineOk || !contactOk) {
      if (first && first.focus) first.focus();
      return null;
    }
    return data;
  }

  var BUDGET_FLOOR = { b1: 0, b2: 1000000, b3: 3000000, b4: 10000000 };

  function estimate(data) {
    var row = TABLE[data.project][data.budget];
    var min = row[0];
    var max = row[1];
    var days = daysText(row[2], row[3]);
    var notes = [row[5]];

    if (BUDGET_FLOOR[data.budget] > max) {
      notes.push("선택하신 예산보다 낮은 범위로 산출되었습니다. 예산 상한에 맞춰 페이지·씬·기능을 넓힐 수 있습니다.");
    }

    if (data.timeline === "t1" && !row[4]) {
      notes.push("희망 일정(2주 내)이 산출된 기간보다 짧습니다. 범위를 줄인 구성이면 착수 가능 여부를 상담에서 확인합니다.");
    } else if (data.timeline === "t2" && row[2] > 30) {
      notes.push("1개월 내 오픈은 산출된 기간보다 짧습니다. 일정을 앞당기려면 씬 수나 페이지 수를 줄여야 합니다.");
    }

    return { min: min, max: max, days: days, notes: notes };
  }

  function summaryText(data) {
    var est = estimate(data);
    var lines = [
      "[QARKO STUDIO 30초 견적]",
      "프로젝트: " + PROJECT_LABEL[data.project],
      "예산 구간: " + BUDGET_LABEL[data.budget],
      "희망 일정: " + TIMELINE_LABEL[data.timeline],
      "연락처: " + data.contact,
      "요청 내용: " + (data.note || "-"),
      "",
      "자동 산출 예상: " + rangeText(est.min, est.max) + " · 기간 " + est.days,
      est.notes.join(" "),
      "",
      "— qarko.com 에서 작성"
    ];
    return lines.join("\n");
  }

  function render(data) {
    var est = estimate(data);
    var body = summaryText(data);
    var subject = "[견적 문의] " + PROJECT_LABEL[data.project] + " · " + rangeText(est.min, est.max);

    var amountLabel = rangeText(est.min, est.max);
    if (amountEl.firstChild && amountEl.firstChild.nodeType === 3) {
      amountEl.firstChild.nodeValue = amountLabel;
    } else {
      amountEl.insertBefore(document.createTextNode(amountLabel), amountEl.firstChild);
    }
    rowsEl.innerHTML = "";
    [
      ["프로젝트", PROJECT_LABEL[data.project]],
      ["예산 구간", BUDGET_LABEL[data.budget]],
      ["희망 일정", TIMELINE_LABEL[data.timeline]],
      ["예상 기간", est.days],
      ["연락처", data.contact]
    ].forEach(function (pair) {
      var row = document.createElement("div");
      var key = document.createElement("span");
      var val = document.createElement("b");
      key.textContent = pair[0];
      val.textContent = pair[1];
      row.appendChild(key);
      row.appendChild(val);
      rowsEl.appendChild(row);
    });

    noteEl.textContent = est.notes.join(" ");
    mailEl.href = "mailto:" + MAILTO +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);
    mailEl.setAttribute("data-summary", body);
    if (kakaoEl) kakaoEl.setAttribute("data-summary", body);
    statusEl.textContent = "";

    track("quote_submit", {
      project: data.project,
      budget: data.budget,
      timeline: data.timeline,
      estimate_min: est.min,
      estimate_max: est.max,
      estimate_days: est.days
    });

    dialog.classList.add("is-done");
    amountEl.focus();
  }

  function openDialog(trigger) {
    lastFocus = trigger || document.activeElement;
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.body.classList.add("quote-open");
    track("quote_start", { surface: surfaceOf(trigger) });
    window.setTimeout(function () {
      if (dialog.classList.contains("is-done")) {
        amountEl.focus();
        return;
      }
      var target = form.querySelector('input[name="project"]:checked') ||
        form.querySelector('input[name="project"]');
      if (target) target.focus();
    }, 60);
  }

  function closeDialog() {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    document.body.classList.remove("quote-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.addEventListener("click", function (event) {
    var opener = event.target.closest("[data-quote-open]");
    if (opener) {
      event.preventDefault();
      openDialog(opener);
      return;
    }
    if (event.target.closest("[data-quote-close]")) {
      event.preventDefault();
      closeDialog();
    }
  });

  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) closeDialog();
  });
  dialog.addEventListener("close", function () {
    document.body.classList.remove("quote-open");
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = collect();
    if (!data) return;
    render(data);
  });

  form.addEventListener("input", function (event) {
    var name = event.target.name;
    if (name === "contact") setError("contact", false);
  });
  form.addEventListener("change", function (event) {
    var name = event.target.name;
    if (name) setError(name, false);
  });

  backEl.addEventListener("click", function () {
    dialog.classList.remove("is-done");
    statusEl.textContent = "";
    var target = form.querySelector('input[name="project"]:checked') ||
      form.querySelector('input[name="project"]');
    if (target) target.focus();
  });

  mailEl.addEventListener("click", function () {
    statusEl.textContent = "메일 앱이 열립니다. 보낸 뒤 이 창은 닫으셔도 됩니다.";
    track("contact_click", { channel: "mail", surface: "quote_result" });
  });

  copyEl.addEventListener("click", function () {
    copySummary(mailEl.getAttribute("data-summary") || "").then(function (ok) {
      statusEl.textContent = ok
        ? "복사했습니다. 메일이나 카카오톡에 붙여넣어 보내 주세요."
        : "복사가 막혔습니다. " + MAILTO + " 로 내용을 보내 주세요.";
    });
    track("contact_click", { channel: "copy", surface: "quote_result" });
  });

  /* The main path out of the result: copy the finished estimate, then open the
     Kakao channel in the same tap so it only needs a paste. The anchor keeps its
     href, so a middle click or a blocked popup still lands on the channel. */
  if (kakaoEl) {
    kakaoEl.addEventListener("click", function () {
      var text = mailEl.getAttribute("data-summary") || "";
      copySummary(text).then(function (ok) {
        statusEl.textContent = ok
          ? "견적 내용을 복사했습니다. 카카오톡 대화창에 붙여넣어 보내 주세요."
          : "카카오톡이 열립니다. ‘내용만 복사’로 견적을 복사해 붙여넣어 주세요.";
      });
      track("contact_click", { channel: "kakao", surface: "quote_result" });
    });
  }
})();
