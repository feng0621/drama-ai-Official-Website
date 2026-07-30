# Cross-domain H5 installation

## Goal

Let iPhone users start from the official website and install the H5 App to their Home Screen without accidentally installing the official website.

## Domains

- Official website: `https://dramaverse.juverse.ai/#/`
- H5 App: `https://h5-v1.juverse.ai/#/welcome`

Safari can only add the current origin to the Home Screen. Therefore the official website must hand off to the H5 App before showing installation instructions.

## Official website behavior

- On an iPhone outside standalone mode, show a fixed “安装到 iPhone” action.
- Clicking it navigates to `https://h5-v1.juverse.ai/#/welcome?install=1`.
- Android behavior remains the configured APK download.
- Desktop and tablet gating remains unchanged.

## H5 App behavior

- Add a global iOS install prompt component above the router.
- Show its fixed action on iPhone Safari when the App is not running in standalone mode.
- Automatically open its instruction sheet when the hash query contains `install=1`.
- Instructions: open in Safari, tap Share, select “添加到主屏幕”.
- Hide all installation UI when launched from the Home Screen.
- Remove `install=1` after consuming it so refresh does not reopen the sheet.

## Manifest

- Manifest and Apple metadata remain on `h5-v1.juverse.ai`.
- Manifest identity, scope, and start URL use the H5 App root and `/welcome` route.
- App icons come from the App repository.

## Failure handling

- If the official website opens inside an in-app browser, the H5 instruction sheet explicitly asks the user to reopen the page in Safari.
- Installation remains a user-controlled Safari action; the website does not claim to force-install an iOS app.

## Verification

- Unit-test iPhone/Android/standalone detection and parsing of the install handoff query.
- Build both Website and App.
- Verify live Manifest and icon return non-HTML 200 responses.
- Verify the official website CTA opens the H5 URL and the H5 App opens the instruction sheet.
