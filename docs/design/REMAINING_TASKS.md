# Remaining Tasks

For the Field Manual interface (see [FIELD_MANUAL.md](FIELD_MANUAL.md)).

- Have an engineer or estimator review the Duct bank content: [DUCT_BANK_ENGINEERING_REVIEW.md](DUCT_BANK_ENGINEERING_REVIEW.md) lists the sources and twenty statements to confirm.
- Have native speakers who work in the trade review the Russian, Ukrainian and Vietnamese wording: the part names in `figures/duct-bank/parts.json` and the term translations in `data/`. The Ukrainian text of all 516 terms was machine-translated from the Russian and English, checked by automated rules and proofread once by a second AI pass (six corrections); no person has read it. The same applies to all three languages of the 38 cards added on 2026-12-23 and the 7 added on 2026-12-24 (estimate, crew, native backfill, survey, quotation, risk, connection): written by AI and the 38 checked by a second AI pass, the 7 not yet; no person has read them.
- Check installation and use on a physical iPhone and Android phone.
- Review with VoiceOver, TalkBack and a desktop screen reader; do a manual keyboard pass of every screen.
- Review every screen in dark mode by eye (text contrast is automated only for the Explorer, the lesson, two term pages and the selected dictionary row).
- Verify real browser zoom, not only the 195 px reflow approximation.
- Write dictionary cards for warning tape and duct tie-down. The lesson teaches both, but without a card a miss cannot enter the review list.
- Redraw the terms in `STAND_INS` (`src/visuals-all.js`): each shares a placeholder drawing with other terms. Starter packs, concrete and deep excavation first.
- Use system figures in practice questions.
- Build generated figures for a second system; the other terms still use the small per-term diagrams.
