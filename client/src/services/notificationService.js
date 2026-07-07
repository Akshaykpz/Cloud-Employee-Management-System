// Re-export everything from the .jsx version.
// The .js file exists so that import paths without an extension
// (e.g. import '...notificationService') resolve here first,
// then follow through to the JSX file which Vite can parse correctly.
export { NotificationProvider, useNotifications } from './notificationService.jsx';
