import { AppRouter } from "@/app/router";
import RootProviders from "@/app/providers/root-providers";

export function App() {
  return (
    <RootProviders>
      <AppRouter />
    </RootProviders>
  );
}

export default App;
