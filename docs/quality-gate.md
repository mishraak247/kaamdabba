# kaamdabba quality gate

Every tool in this repo must pass all of these before it ships:

- [ ] Real, evidenced problem (links in the tool README)
- [ ] Works offline after first load (airplane-mode test)
- [ ] Uploads nothing; no accounts, analytics, or paid APIs
- [ ] Math has known-value + property tests; `npm test` green
- [ ] Keyboard-complete, labelled, contrast-checked UI
- [ ] README with screenshot/preview, usage, and honest limits
- [ ] English UI; Hindi/Marathi strings where feasible
- [ ] MIT-compatible code only; third-party assets credited

Cadence: at least one new unique tool per week, alternating with maintenance
releases. Quality over count — a tool that fails the gate waits.
