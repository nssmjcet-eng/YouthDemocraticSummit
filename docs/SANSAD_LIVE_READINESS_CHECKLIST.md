# SANSAD LIVE — Event-Day Super Admin Readiness Checklist

- [ ] Add `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`) to `.env` / Vercel environment variables.
- [ ] Enable Email/Password sign-in provider in Firebase Authentication Console.
- [ ] In Admin Panel -> **Sansad Live** -> **MP Credentials**, click **Sync 125-MP Roster** and verify 75 Lok Sabha (`YDS-LS-001`..`075`) and 50 Rajya Sabha (`YDS-RS-001`..`050`) MPs.
- [ ] Generate credentials in bulk and securely distribute one-time credential cards to MPs.
- [ ] Assign Presiding Officer roles (`SPEAKER_LOK_SABHA`, `CHAIRMAN_RAJYA_SABHA`, `JOINT_PRESIDING_OFFICER`) and granular admin permissions.
- [ ] Verify MongoDB Atlas connection pool (`maxPoolSize: 10`) and free-tier storage/connection headroom.
- [ ] Conduct a full rehearsal division in **Day 02 — Lok Sabha** and **Day 03 — Rajya Sabha** modes before opening public **Sansad Live** visibility.
- [ ] Confirm **Emergency Voting Suspension** and **Public Visibility -> SUSPENDED** controls work as expected.
- [ ] Keep **Sansad Live** in `COMING_SOON` until explicit Super Admin activation on event day.
