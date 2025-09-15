# ZenBrowse - A Cleaner, Faster, More Private Web Experience

ZenBrowse is a comprehensive browser extension that provides a cleaner, faster, and more private web browsing experience by intelligently removing distractions and protecting user data. Built with React, TypeScript, and Vite for modern development practices.

## 🌟 Features

### Core Features (MVP)

- **🚫 Robust Ad and Tracker Blocker**

  - Blocks in-video sponsorships, auto-playing videos, pop-ups, and intrusive ads
  - Prevents non-consensual tracking with privacy-focused blocking
  - Leverages existing ad-blocking list formats (EasyList, EasyPrivacy)

- **🍪 Automated Cookie Consent Manager**

  - Automatically handles cookie acceptance prompts
  - Defaults to declining non-essential cookies
  - Chooses privacy-friendly settings automatically

- **📖 Distraction-Free Reading Mode**

  - Toggle button in browser toolbar for instant activation
  - Strips away distracting web content and interactive elements
  - Focuses on main textual and image content

- **⏸️ Inactive Tab Suspension**
  - Automatically suspends tabs inactive for configurable periods
  - Saves memory while keeping tabs visible
  - User-configurable suspension delay (5, 10, 15+ minutes)

## 🛠️ Technical Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite with custom extension configuration
- **Extension**: Chrome Extension Manifest V3
- **Styling**: CSS3 with modern design patterns
- **Development**: ESLint, Hot Module Replacement

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ and npm
- Chrome/Chromium-based browser
- Git

### Development Setup

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd ZenB
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start development server**

   ```bash
   npm run dev
   ```

4. **Build for production**

   ```bash
   npm run build
   ```

5. **Package extension**
   ```bash
   npm run build-extension
   ```

### Installing in Chrome

#### Development Mode

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked" and select the `dist` folder
4. The extension should now appear in your extensions list

#### Production Install

1. Build and package the extension: `npm run build-extension`
2. Find the generated `.zip` file in the `package/` directory
3. In Chrome extensions, click "Load unpacked" and select the extracted folder
4. Or submit to Chrome Web Store for public distribution

## 📁 Project Structure

```
ZenB/
├── src/
│   ├── background/           # Background scripts
│   │   └── background.ts     # Main background service worker
│   ├── content-scripts/      # Content scripts
│   │   ├── main.ts          # Main content script coordinator
│   │   ├── ad-blocker.ts    # Ad blocking functionality
│   │   ├── cookie-consent.ts # Cookie consent automation
│   │   └── reading-mode.ts   # Reading mode implementation
│   ├── popup/               # Extension popup UI
│   │   ├── index.html       # Popup HTML template
│   │   ├── popup.tsx        # Popup entry point
│   │   ├── PopupApp.tsx     # Main popup component
│   │   └── popup.css        # Popup styles
│   ├── options/             # Options page
│   │   ├── index.html       # Options HTML template
│   │   ├── options.tsx      # Options entry point
│   │   ├── OptionsApp.tsx   # Main options component
│   │   └── options.css      # Options styles
│   ├── pages/               # Additional pages
│   │   └── suspended.html   # Tab suspension page
│   ├── utils/               # Utility functions
│   │   └── common.ts        # Common utilities
│   ├── types/               # TypeScript definitions
│   │   └── extension.ts     # Extension-specific types
│   └── manifest.json        # Extension manifest template
├── public/
│   ├── rules/               # Blocking rules
│   │   ├── adblock-rules.json
│   │   └── privacy-rules.json
│   └── icons/               # Extension icons
├── scripts/
│   └── package.js           # Build and packaging scripts
├── package.json             # Project configuration
├── vite.config.ts          # Vite configuration
├── tsconfig.json           # TypeScript configuration
└── README.md               # This file
```

## 🧩 Architecture

### Background Script

- **Service Worker**: Manages tab states, settings, and statistics
- **Tab Management**: Handles tab suspension and reactivation
- **Message Passing**: Coordinates between popup, options, and content scripts

### Content Scripts

- **Ad Blocker**: Removes ads and tracking elements using CSS selectors and network blocking
- **Cookie Consent**: Automatically interacts with cookie banners using predefined rules
- **Reading Mode**: Applies distraction-free styling and content filtering
- **Main Coordinator**: Manages communication and feature coordination

### User Interface

- **Popup**: Quick access to toggles, statistics, and reading mode
- **Options Page**: Comprehensive settings and configuration
- **Suspended Page**: Informative page shown for suspended tabs

## ⚙️ Configuration

### Settings

All settings are stored in Chrome's sync storage and include:

- **Ad Blocking**: Enable/disable ad and tracker blocking
- **Cookie Consent**: Automatic cookie banner handling
- **Tab Suspension**: Auto-suspend inactive tabs
- **Suspension Delay**: Time before tabs are suspended (minutes)
- **Reading Mode**: Default reading mode behavior
- **Strict Privacy**: Enhanced privacy protection

### Blocking Rules

Ad and privacy blocking rules are defined in JSON format:

- `public/rules/adblock-rules.json` - Ad blocking rules
- `public/rules/privacy-rules.json` - Privacy protection rules

Rules follow Chrome's declarativeNetRequest format for optimal performance.

## 🔧 Development

### Available Scripts

- `npm run dev` - Start development server with HMR
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run build-extension` - Build and package extension
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint errors

### Development Workflow

1. **Setup**: Clone repo and install dependencies
2. **Development**: Run `npm run dev` for hot reloading
3. **Testing**: Load unpacked extension in Chrome
4. **Building**: Use `npm run build` for production builds
5. **Packaging**: Use `npm run build-extension` for distribution

### Adding New Features

1. **Content Scripts**: Add new scripts to `src/content-scripts/`
2. **Background Logic**: Extend `src/background/background.ts`
3. **UI Components**: Add to `src/popup/` or `src/options/`
4. **Types**: Define in `src/types/extension.ts`
5. **Manifest**: Update `src/manifest.json` if needed

## 🐛 Troubleshooting

### Common Issues

**Extension not loading**

- Check that all required files are in the `dist` folder
- Verify manifest.json is valid
- Check Chrome extensions developer console for errors

**Content scripts not working**

- Ensure proper permissions in manifest.json
- Check for JavaScript errors in page console
- Verify content script matches patterns

**Build failures**

- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Check TypeScript errors: `npm run build`
- Verify all dependencies are installed

### Debug Mode

Enable debug logging by setting `DEBUG=true` in localStorage:

```javascript
localStorage.setItem("DEBUG", "true");
```

## 📊 Performance

### Optimization Features

- **Lazy Loading**: Components load only when needed
- **Memory Management**: Automatic tab suspension saves RAM
- **Network Blocking**: Prevents loading of blocked resources
- **CSS Optimization**: Minimal, efficient stylesheets

### Monitoring

The extension tracks:

- Ads and trackers blocked
- Memory saved through tab suspension
- Cookie banners handled
- Performance improvements

## 🔒 Privacy

ZenBrowse is designed with privacy-first principles:

- **No Data Collection**: No user data is collected or transmitted
- **Local Storage**: All settings stored locally in browser
- **Minimal Permissions**: Only requests necessary permissions
- **Transparent Blocking**: Open-source blocking rules

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Use ESLint for code quality
- Test thoroughly in multiple browsers
- Update documentation for new features

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- EasyList and EasyPrivacy for ad-blocking rules inspiration
- Chrome Extension documentation and community
- React and Vite development teams
- All contributors and testers

## 📞 Support

For support, please:

1. Check the troubleshooting section above
2. Search existing issues on GitHub
3. Create a new issue with detailed information
4. Join our community discussions

---

**ZenBrowse** - _Making the web cleaner, faster, and more private, one tab at a time._
