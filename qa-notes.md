# QA Notes

## 2026-08-23 — Identity and reporting update

The Tourist route rendered its protected sign-in gate cleanly at both 1280×720 and 375×812. The automated preview session has an expired authentication token, so the signed-in identity and reporting surfaces were validated through focused component tests and the complete regression suite rather than a live authenticated browser capture. The production build succeeded.
