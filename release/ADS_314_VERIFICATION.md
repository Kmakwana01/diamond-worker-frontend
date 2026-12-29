# DailyWork 3.1.4 / code 14

- Added a raised center Add Work button with a curved navigation cradle, retaining navy/purple colors and all four tabs. It opens the existing Add flow.
- The button is contained in reserved navigation space below the banner, without overlapping its creative. Existing SafeAreaView retains the system bottom inset. Tabs and the new button have accessibility labels and busy-state guards.
- No SDK, ad ID, consent flow, ad policy, database or permission changes from 3.1.3. That version's app-open and privacy-policy guidance still applies.
- TypeScript passed after the navigation source update. Production ads configuration passed. No new tests were needed for this layout-only change.
- Release APK and AAB build succeeded in 3m 26s: `.expo/navigation-314-build.log`. APK metadata confirms version 3.1.4/code 14.
- APK signature verified against the existing upload certificate. The compiled AAB contains all four configured production ad units and no obsolete publisher ID.
- APK 16 KB zip alignment and all 28 64-bit ELF LOAD alignments passed. Runtime 16 KB testing remains separate.
- APK: `D:/Worker_App/DailyWork-3.1.4.apk`, SHA256 `81834FA6325E8A7E9354472BDDF858E8ADF891BD51EB6FA32ACD2371F477FB08`.
- AAB: `D:/Worker_App/DailyWork-3.1.4.aab`, SHA256 `04BCA120BB296138791B8EC177AFB77AB8CA077C8F2CE24D6EF0D346BFFB5A23`.
- Previous versioned artifacts preserved.
- Phone installation and visual verification are manual and have not been performed for this build.
