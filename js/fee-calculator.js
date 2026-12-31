/* Freelance Platform Fee Calculator — client-side only, no tracking, no backend.
   All fee schedules verified against official documentation on 2026-12-31. */
(function (root) {
  "use strict";

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function fmtUSD(n) {
    return "$" + round2(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtPct(n) {
    return round2(n).toFixed(1) + "%";
  }

  function calcPlatforms(amount, paymentMethod, upworkSchedule) {
    var amt = Number(amount);
    if (!isFinite(amt) || amt <= 0) amt = 0;
    var isAch = paymentMethod === "ach";
    var isPostJan14 = upworkSchedule === "post20270114";

    // 1. Upwork (Basic plan)
    // Pre Jan 14, 2027: 3% US ACH / 5% card or PayPal (7.99% in some locations).
    // From Jan 14, 2027 (new Basic contracts): 5% US ACH / 7% card & other methods.
    // Plus one-time Contract Initiation Fee $0.99-$14.99 on new Marketplace/Project Catalog contracts.
    // Freelancer Service Fee: 0%-15% variable per contract.
    var upClientRate = isPostJan14 ? (isAch ? 0.05 : 0.07) : (isAch ? 0.03 : 0.05);
    var upClientFee = round2(amt * upClientRate);
    var upClientTotal = round2(amt + upClientFee);
    var upFlMinFee = 0;
    var upFlMaxFee = round2(amt * 0.15);
    var upFlMinNet = round2(amt - upFlMaxFee);
    var upFlMaxNet = round2(amt - upFlMinFee);

    // 2. Fiverr (Standard order)
    // Buyer service fee: 5.5% + $3.50 small-order fee on orders under $200.
    // Seller fee: 20% (earns 80%).
    var fivSmall = amt > 0 && amt < 200 ? 3.5 : 0;
    var fivClientFee = round2(amt * 0.055 + fivSmall);
    var fivClientTotal = round2(amt + fivClientFee);
    var fivFlFee = round2(amt * 0.20);
    var fivFlNet = round2(amt - fivFlFee);

    // 3. Freelancer.com (Fixed-price project)
    // Client: 3% or $3.00 whichever is greater.
    // Freelancer: 10% or $5.00 whichever is greater.
    var flClientFee = amt > 0 ? round2(Math.max(amt * 0.03, 3.0)) : 0;
    var flClientTotal = round2(amt + flClientFee);
    var flFlFee = amt > 0 ? round2(Math.max(amt * 0.10, 5.0)) : 0;
    var flFlNet = round2(Math.max(0, amt - flFlFee));

    // 4. Guru (Free Employer / Basic Freelancer)
    // Client handling fee: 2.9% by card/PayPal; 0% net via eCheck/wire (100% cashback).
    // Freelancer job fee: 9% on Basic/Basic+ (5%-7% on paid memberships).
    var guruClientFee = isAch ? 0 : round2(amt * 0.029);
    var guruClientTotal = round2(amt + guruClientFee);
    var guruFlFee = round2(amt * 0.09);
    var guruFlNet = round2(amt - guruFlFee);

    // 5. Contra (Free Independent plan)
    // Client processing fee (Stripe/processor): domestic card 2.9% + $0.30; US ACH 0.8% capped at $5.00 (approval required).
    // Freelancer platform fee (Free plan): $15 on $1-$499, $29 on $500+ ($0 on Contra Pro).
    var contraClientFee = 0;
    if (amt > 0) {
      contraClientFee = isAch ? round2(Math.min(amt * 0.008, 5.0)) : round2(amt * 0.029 + 0.30);
    }
    var contraClientTotal = round2(amt + contraClientFee);
    var contraFlFee = amt <= 0 ? 0 : (amt < 500 ? 15.0 : 29.0);
    var contraFlNet = round2(Math.max(0, amt - contraFlFee));

    // 6. Malt (Starter plan, excl. tax)
    // Client service fee: 10% (Starter), 15% (Advanced), custom (Enterprise).
    // Freelancer service fee: 5% excl. tax (10% dropping to 5% after 6 months on some FR/ES/BE projects).
    var maltClientFee = round2(amt * 0.10);
    var maltClientTotal = round2(amt + maltClientFee);
    var maltFlFee = round2(amt * 0.05);
    var maltFlNet = round2(amt - maltFlFee);

    // 7. PeoplePerHour (Standard buyer, first project with buyer, USD tier equivalents)
    // Buyer: £0.60 + 10% (shown as $0.75 approx. + 10% with explicit GBP note: £0.60 + 10%).
    // Wait: to avoid inventing an FX rate, use exact 10% + note "+ £0.60 fixed buyer fee".
    // Freelancer lifetime-per-buyer tiers (USD equivalents per PPH Help: $350 / $7,000):
    // 20% on first $350, 7.5% on $350-$7,000, 3.5% above $7,000 (min £1 / $1.25 excl. VAT).
    var pphClientPctFee = round2(amt * 0.10);
    var pphClientTotal = round2(amt + pphClientPctFee);
    var pphTier1 = Math.min(amt, 350);
    var pphTier2 = Math.min(Math.max(amt - 350, 0), 7000 - 350);
    var pphTier3 = Math.max(amt - 7000, 0);
    var pphFlFee = amt > 0 ? round2(pphTier1 * 0.20 + pphTier2 * 0.075 + pphTier3 * 0.035) : 0;
    var pphFlNet = round2(Math.max(0, amt - pphFlFee));

    return [
      {
        id: "upwork",
        name: "Upwork",
        plan: isPostJan14 ? "Basic (from Jan 14, 2027)" : "Basic (before Jan 14, 2027)",
        clientFee: upClientFee,
        clientTotal: upClientTotal,
        clientNote: (upClientRate * 100).toFixed(0) + "% " + (isAch ? "U.S. ACH" : "card/PayPal") + " + $0.99–$14.99 one-time initiation fee on new contracts",
        flFeeMin: upFlMinFee,
        flFeeMax: upFlMaxFee,
        flNetMin: upFlMinNet,
        flNetMax: upFlMaxNet,
        flNote: "0%–15% variable per contract",
        takeMin: round2(upClientFee + upFlMinFee),
        takeMax: round2(upClientFee + upFlMaxFee),
        isRange: true,
        sourceLabel: "Upwork Help (Client, Freelancer, Initiation)",
        sourceUrl: "https://support.upwork.com/hc/en-us/articles/4660220468499-What-is-the-Client-Marketplace-Fee",
        guideUrl: "../articles/upwork-fees-explained",
        checked: "2026-12-31"
      },
      {
        id: "fiverr",
        name: "Fiverr",
        plan: "Standard order",
        clientFee: fivClientFee,
        clientTotal: fivClientTotal,
        clientNote: fivSmall > 0 ? "5.5% + $3.50 small-order fee (under $200)" : "5.5% buyer service fee",
        flFeeMin: fivFlFee,
        flFeeMax: fivFlFee,
        flNetMin: fivFlNet,
        flNetMax: fivFlNet,
        flNote: "20% flat seller fee",
        takeMin: round2(fivClientFee + fivFlFee),
        takeMax: round2(fivClientFee + fivFlFee),
        isRange: false,
        sourceLabel: "Fiverr Help (Orders & Earnings)",
        sourceUrl: "https://help.fiverr.com/hc/en-us/articles/360050216133-Paying-for-orders-extras-or-custom-offers",
        guideUrl: "../articles/fiverr-fees-explained",
        checked: "2026-12-31"
      },
      {
        id: "freelancer",
        name: "Freelancer.com",
        plan: "Fixed-price project",
        clientFee: flClientFee,
        clientTotal: flClientTotal,
        clientNote: "3% or $3.00 min (hourly: 3%)",
        flFeeMin: flFlFee,
        flFeeMax: flFlFee,
        flNetMin: flFlNet,
        flNetMax: flFlNet,
        flNote: "10% or $5.00 min (15% Preferred)",
        takeMin: round2(flClientFee + flFlFee),
        takeMax: round2(flClientFee + flFlFee),
        isRange: false,
        sourceLabel: "Freelancer.com Fees & Charges",
        sourceUrl: "https://www.freelancer.com/feesandcharges",
        guideUrl: "../articles/freelancer-com-fees-explained",
        checked: "2026-12-31"
      },
      {
        id: "guru",
        name: "Guru",
        plan: "Free Employer / Basic Freelancer",
        clientFee: guruClientFee,
        clientTotal: guruClientTotal,
        clientNote: isAch ? "0% net via eCheck/wire (100% cashback)" : "2.9% handling fee (0% via eCheck/wire)",
        flFeeMin: guruFlFee,
        flFeeMax: guruFlFee,
        flNetMin: guruFlNet,
        flNetMax: guruFlNet,
        flNote: "9% Basic (5%–7% paid plans)",
        takeMin: round2(guruClientFee + guruFlFee),
        takeMax: round2(guruClientFee + guruFlFee),
        isRange: false,
        sourceLabel: "Guru Employer & Freelancer Pricing",
        sourceUrl: "https://www.guru.com/pricing-employer/",
        guideUrl: "../articles/guru-fees-explained",
        checked: "2026-12-31"
      },
      {
        id: "contra",
        name: "Contra",
        plan: "Free Independent plan",
        clientFee: contraClientFee,
        clientTotal: contraClientTotal,
        clientNote: isAch ? "0.8% US ACH processor fee, $5 cap (approval required)" : "2.9% + $0.30 domestic card processor fee",
        flFeeMin: contraFlFee,
        flFeeMax: contraFlFee,
        flNetMin: contraFlNet,
        flNetMax: contraFlNet,
        flNote: (amt < 500 ? "$15" : "$29") + " Free plan fee ($0 on Pro); excl. payout FX",
        takeMin: round2(contraClientFee + contraFlFee),
        takeMax: round2(contraClientFee + contraFlFee),
        isRange: false,
        sourceLabel: "Contra Help — Fees Overview",
        sourceUrl: "https://help.contra.com/en/articles/9322934-fees-overview",
        guideUrl: "../articles/contra-commission-free",
        checked: "2026-12-31"
      },
      {
        id: "malt",
        name: "Malt",
        plan: "Starter plan (excl. tax)",
        clientFee: maltClientFee,
        clientTotal: maltClientTotal,
        clientNote: "10% Starter (15% Advanced)",
        flFeeMin: maltFlFee,
        flFeeMax: maltFlFee,
        flNetMin: maltFlNet,
        flNetMax: maltFlNet,
        flNote: "5% standard (10% first 6 mo on some FR/ES/BE projects)",
        takeMin: round2(maltClientFee + maltFlFee),
        takeMax: round2(maltClientFee + maltFlFee),
        isRange: false,
        sourceLabel: "Malt Help (Updated Dec 2026)",
        sourceUrl: "https://help.malt.com/hc/en-150/articles/29567589850002-What-are-Malt-service-fees-and-offers",
        guideUrl: "../articles/malt-fees-explained",
        checked: "2026-12-31"
      },
      {
        id: "pph",
        name: "PeoplePerHour",
        plan: "Standard buyer, first project (excl. VAT)",
        clientFee: pphClientPctFee,
        clientTotal: pphClientTotal,
        clientNote: "10% + £0.60 fixed buyer fee (GBP-published)",
        flFeeMin: pphFlFee,
        flFeeMax: pphFlFee,
        flNetMin: pphFlNet,
        flNetMax: pphFlNet,
        flNote: "Tiered per buyer: 20% ≤$350, 7.5% to $7k, 3.5% over $7k",
        takeMin: round2(pphClientPctFee + pphFlFee),
        takeMax: round2(pphClientPctFee + pphFlFee),
        isRange: false,
        sourceLabel: "PPH Support & Terms (Dec 2026)",
        sourceUrl: "https://support.peopleperhour.com/hc/en-us/articles/205218337-Freelancer-commission-fees",
        guideUrl: "../articles/peopleperhour-fees-explained",
        checked: "2026-12-31"
      }
    ];
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { calcPlatforms: calcPlatforms, round2: round2 };
    return;
  }

  function init() {
    var form = document.getElementById("fee-calc-form");
    var amountInput = document.getElementById("calc-amount");
    var tbody = document.getElementById("calc-tbody");
    var summaryEl = document.getElementById("calc-summary");
    if (!form || !amountInput || !tbody) return;

    // Default Upwork schedule based on current date (Jan 14, 2027 UTC)
    var defaultPost = new Date() >= new Date("2027-01-14T00:00:00Z");
    var postRadio = document.getElementById("upwork-post");
    var preRadio = document.getElementById("upwork-pre");
    if (postRadio && preRadio) {
      postRadio.checked = defaultPost;
      preRadio.checked = !defaultPost;
    }

    function getChecked(name, fallback) {
      var el = form.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : fallback;
    }

    function render() {
      var raw = parseFloat(amountInput.value);
      var amt = isFinite(raw) && raw > 0 ? Math.min(raw, 10000000) : 0;
      var pm = getChecked("payment_method", "card");
      var up = getChecked("upwork_schedule", "post20270114");
      var rows = calcPlatforms(amt, pm, up);

      // Summary cards
      if (summaryEl) {
        if (amt <= 0) {
          summaryEl.innerHTML = '<div class="calc-stat"><span>Enter a project amount above $0 to compare fees.</span></div>';
        } else {
          var sortedByClient = rows.slice().sort(function (a, b) { return a.clientTotal - b.clientTotal; });
          var lowestClient = sortedByClient[0];
          var highestClient = sortedByClient[sortedByClient.length - 1];
          var sortedByTake = rows.slice().sort(function (a, b) { return a.takeMax - b.takeMax; });
          var lowestTake = sortedByTake[0];
          var highestTake = sortedByTake[sortedByTake.length - 1];
          summaryEl.innerHTML =
            '<div class="calc-stat"><span class="calc-stat-label">Lowest client total</span><strong>' +
              fmtUSD(lowestClient.clientTotal) + '</strong><span class="calc-stat-sub">' + lowestClient.name + ' (' + fmtUSD(lowestClient.clientFee) + ' fee)</span></div>' +
            '<div class="calc-stat"><span class="calc-stat-label">Highest client total</span><strong>' +
              fmtUSD(highestClient.clientTotal) + '</strong><span class="calc-stat-sub">' + highestClient.name + ' (' + fmtUSD(highestClient.clientFee) + ' fee)</span></div>' +
            '<div class="calc-stat"><span class="calc-stat-label">Smallest combined platform take</span><strong>' +
              fmtUSD(lowestTake.takeMax) + '</strong><span class="calc-stat-sub">' + lowestTake.name + ' (' + fmtPct((lowestTake.takeMax / amt) * 100) + ')</span></div>' +
            '<div class="calc-stat"><span class="calc-stat-label">Largest combined platform take</span><strong>' +
              fmtUSD(highestTake.takeMax) + '</strong><span class="calc-stat-sub">' + highestTake.name + ' (' + fmtPct((highestTake.takeMax / amt) * 100) + ')</span></div>';
        }
      }

      // Table rows
      tbody.innerHTML = rows.map(function (r) {
        var clientStr = r.id === "pph" && amt > 0
          ? "<strong>" + fmtUSD(r.clientTotal) + "</strong> + £0.60<br><small>Fee: " + fmtUSD(r.clientFee) + " + £0.60 · " + r.clientNote + "</small>"
          : "<strong>" + fmtUSD(r.clientTotal) + "</strong><br><small>Fee: " + fmtUSD(r.clientFee) + " · " + r.clientNote + "</small>";

        var flStr = r.isRange
          ? "<strong>" + fmtUSD(r.flNetMin) + " – " + fmtUSD(r.flNetMax) + "</strong><br><small>Fee: " + fmtUSD(r.flFeeMin) + "–" + fmtUSD(r.flFeeMax) + " · " + r.flNote + "</small>"
          : "<strong>" + fmtUSD(r.flNetMin) + "</strong><br><small>Fee: " + fmtUSD(r.flFeeMin) + " · " + r.flNote + "</small>";

        var pctMin = amt > 0 ? fmtPct((r.takeMin / amt) * 100) : "0.0%";
        var pctMax = amt > 0 ? fmtPct((r.takeMax / amt) * 100) : "0.0%";
        var takeStr = r.isRange
          ? "<strong>" + fmtUSD(r.takeMin) + " – " + fmtUSD(r.takeMax) + "</strong><br><small>" + pctMin + " – " + pctMax + " of project (+ init. fee)</small>"
          : (r.id === "pph" && amt > 0
              ? "<strong>" + fmtUSD(r.takeMin) + "</strong> + £0.60<br><small>" + pctMin + " + £0.60</small>"
              : "<strong>" + fmtUSD(r.takeMin) + "</strong><br><small>" + pctMin + " of project</small>");

        return (
          "<tr>" +
            '<th scope="row"><strong>' + r.name + '</strong><br><small>' + r.plan + ' · <a href="' + r.guideUrl + '">Full guide</a></small></th>' +
            "<td>" + clientStr + "</td>" +
            "<td>" + flStr + "</td>" +
            "<td>" + takeStr + "</td>" +
            '<td><a href="' + r.sourceUrl + '" rel="noopener noreferrer">' + r.sourceLabel + '</a><br><small>Checked ' + r.checked + "</small></td>" +
          "</tr>"
        );
      }).join("");
    }

    amountInput.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });

    var presets = form.querySelectorAll("[data-preset]");
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener("click", function () {
        amountInput.value = this.getAttribute("data-preset");
        render();
      });
    }

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
