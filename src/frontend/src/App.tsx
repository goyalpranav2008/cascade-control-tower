import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { Layout } from "./components/Layout";
import CapacityMarketplacePage from "./pages/CapacityMarketplacePage";
import CrisisPlaybookPage from "./pages/CrisisPlaybookPage";
import HubStatusPage from "./pages/HubStatusPage";
import SLACompensationPage from "./pages/SLACompensationPage";
import SmartRoutingPage from "./pages/SmartRoutingPage";
import ThroughputMonitorPage from "./pages/ThroughputMonitorPage";

const rootRoute = createRootRoute({
  component: () => (
    <Layout>
      <Outlet />
    </Layout>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HubStatusPage,
});

const routingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/routing",
  component: SmartRoutingPage,
});

const crisisRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/crisis",
  component: CrisisPlaybookPage,
});

const marketplaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/marketplace",
  component: CapacityMarketplacePage,
});

const slaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/sla",
  component: SLACompensationPage,
});

const throughputRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/throughput",
  component: ThroughputMonitorPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  routingRoute,
  crisisRoute,
  marketplaceRoute,
  slaRoute,
  throughputRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
