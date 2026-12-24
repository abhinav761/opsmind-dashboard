import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ProtectedRoute } from "@/components/ProtectedRoute";

const auth = vi.hoisted(() => ({
  isLoading: false,
  session: null as object | null,
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));

describe("ProtectedRoute", () => {
  it.each([
    { state: "loading", isLoading: true, session: null, visible: "" },
    {
      state: "signed out",
      isLoading: false,
      session: null,
      visible: "Sign in",
    },
    {
      state: "signed in",
      isLoading: false,
      session: {},
      visible: "Private page",
    },
  ])("handles $state", ({ isLoading, session, visible }) => {
    Object.assign(auth, { isLoading, session });
    render(
      <MemoryRouter
        initialEntries={["/dashboard"]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route path="/login" element={<div>Sign in</div>} />
          <Route
            path="/dashboard"
            element={<ProtectedRoute>Private page</ProtectedRoute>}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.queryByText("Private page") !== null).toBe(
      visible === "Private page",
    );
    expect(screen.queryByText("Sign in") !== null).toBe(visible === "Sign in");
  });
});
