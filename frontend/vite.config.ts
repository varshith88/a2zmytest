import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  // Determine the environment prefix
  const appEnv = process.env.VITE_APP_ENV || mode; // Use VITE_APP_ENV if set, else Vite's mode
  const prefix = appEnv.toUpperCase(); // DEV, QA, PROD

  return {
    root: path.resolve(__dirname),   // Ensure root is exactly this folder
    server: {
      host: "::",
      port: 8080,
      allowedHosts: ["a2zmytest.com"],
      fs: {
        strict: true,                // Block anything outside the root
        deny: ['.git'],              // Explicit deny for .git folder
      },
      proxy: {
        '/companies': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/companies/, ''),
        },
        '/batches': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/batches/, ''),
        },
        '/questions': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/questions/, ''),
        },
        '/exam/verify': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/exam\/verify/, ''),
        },
        '/exam/submit': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/exam\/submit/, ''),
        },
        '/exam/verify-batch-password': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/exam\/verify-batch-password/, ''),
        },
        '/company/hrs': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/company\/hrs/, ''),
        },
        '/activity': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/activity/, ''),
        },
        '/uploads': {
          target: env.VITE_API_BASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/uploads/, ''),
        },
      },
    },
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    optimizeDeps: {
      exclude: ["lucide-react", "react-router-dom", ".git"],
    },
  };
});
