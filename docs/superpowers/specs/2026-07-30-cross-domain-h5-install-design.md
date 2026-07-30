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
- Android downloads the Website-owned `/剧元宇宙-release.apk`.
- Desktop and tablet gating remains unchanged.
- Both poster QR images point to `https://dramaverse.juverse.ai/#/install`.
- The `/install` landing automatically sends Android to the APK and iPhone to the H5 installation gate without flashing poster content.

## H5 App behavior

- Add a root-level browser gate before the router view.
- Native IPA/APK and installed standalone PWA sessions render the complete App.
- An iPhone browser renders only a full-screen installation tutorial; App routes and content remain hidden.
- Android, iPad, and desktop browsers render only an unsupported-device screen.
- Latest iPhone Safari instructions: tap Menu, Share, “查看更多”, then “添加到主屏幕”.
- The tutorial includes a looping CSS/SVG animation that highlights Safari Share and “添加到主屏幕”.
- A successful standalone launch writes a local installed marker. Later Safari visits show “已经添加到主屏幕” with an option to reopen the tutorial.
- Remove `install=1` after consuming it so refresh does not reopen the sheet.

## Manifest

- Manifest and Apple metadata remain on `h5-v1.juverse.ai`.
- Manifest identity, scope, and start URL use the H5 App root and `/welcome` route.
- App icons come from the App repository.

## Failure handling

- If the official website opens inside an in-app browser, the H5 browser gate explicitly asks the user to reopen the page in Safari.
- Changing the hash route cannot bypass the root-level browser gate.
- The installed marker is advisory only because iOS exposes no reliable installed-PWA query API.
- Installation remains a user-controlled Safari action; the website does not claim to force-install an iOS app.

## Verification

- Unit-test iPhone/Android/standalone detection and parsing of the install handoff query.
- Build both Website and App.
- Verify live Manifest and icon return non-HTML 200 responses.
- Verify the official website CTA opens the H5 URL and the H5 App opens the instruction sheet.
