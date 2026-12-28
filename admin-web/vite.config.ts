import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Workaround for Windows Node v24 spawn EPERM in Vite's `net use` realpath check
  resolve: {
    preserveSymlinks: true,
  },
  server: { port: 5174 },
});
