import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import type { ServiceName, EnvName } from "@/components/app/TargetSelector";

export function useDashboardFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Helper to parse comma-separated services or support old single "service" parameter
  const getInitialServices = (): ServiceName[] => {
    const servicesUrl = searchParams.get("services");
    if (servicesUrl !== null) {
      return servicesUrl ? (servicesUrl.split(",") as ServiceName[]) : [];
    }
    const singleServiceUrl = searchParams.get("service");
    if (singleServiceUrl !== null) {
      return singleServiceUrl && singleServiceUrl !== "all"
        ? [singleServiceUrl as ServiceName]
        : [];
    }
    const saved = localStorage.getItem("opsmind_selected_services");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  };

  const getInitialEnvs = (): EnvName[] => {
    const envsUrl = searchParams.get("envs");
    if (envsUrl !== null) {
      return envsUrl ? (envsUrl.split(",") as EnvName[]) : [];
    }
    const saved = localStorage.getItem("opsmind_selected_envs");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    return [];
  };

  const getInitialPaused = (): boolean => {
    const pausedUrl = searchParams.get("paused");
    if (pausedUrl !== null) {
      return pausedUrl === "true";
    }
    const saved = localStorage.getItem("opsmind_paused");
    return saved === "true";
  };

  const [selectedServices, setSelectedServicesState] =
    useState<ServiceName[]>(getInitialServices);
  const [selectedEnvs, setSelectedEnvsState] =
    useState<EnvName[]>(getInitialEnvs);
  const [paused, setPausedState] = useState<boolean>(getInitialPaused);

  // Sync state changes to URL and localStorage
  useEffect(() => {
    const newParams = new URLSearchParams(window.location.search);

    // Sync Services
    if (selectedServices.length > 0) {
      newParams.set("services", selectedServices.join(","));
      // Sync backward-compatible single service parameter if it's length 1
      if (selectedServices.length === 1) {
        newParams.set("service", selectedServices[0]);
      } else {
        newParams.delete("service");
      }
    } else {
      newParams.delete("services");
      newParams.delete("service");
    }
    localStorage.setItem(
      "opsmind_selected_services",
      JSON.stringify(selectedServices),
    );

    // Sync Envs
    if (selectedEnvs.length > 0) {
      newParams.set("envs", selectedEnvs.join(","));
    } else {
      newParams.delete("envs");
    }
    localStorage.setItem("opsmind_selected_envs", JSON.stringify(selectedEnvs));

    // Sync Paused
    if (paused) {
      newParams.set("paused", "true");
    } else {
      newParams.delete("paused");
    }
    localStorage.setItem("opsmind_paused", String(paused));

    // Only update if search params actually changed to avoid infinite render loops
    const currentSearch = searchParams.toString();
    const nextSearch = newParams.toString();
    if (currentSearch !== nextSearch) {
      setSearchParams(newParams, { replace: true });
    }
  }, [selectedServices, selectedEnvs, paused, setSearchParams, searchParams]);

  // Sync URL changes back to state (e.g. back/forward buttons or external links)
  useEffect(() => {
    const servicesUrl = searchParams.get("services");
    const singleServiceUrl = searchParams.get("service");
    const envsUrl = searchParams.get("envs");
    const pausedUrl = searchParams.get("paused");

    let nextServices: ServiceName[] = [];
    if (servicesUrl !== null) {
      nextServices = servicesUrl
        ? (servicesUrl.split(",") as ServiceName[])
        : [];
    } else if (singleServiceUrl !== null) {
      nextServices =
        singleServiceUrl && singleServiceUrl !== "all"
          ? [singleServiceUrl as ServiceName]
          : [];
    } else {
      const saved = localStorage.getItem("opsmind_selected_services");
      if (saved) {
        try {
          nextServices = JSON.parse(saved);
        } catch (e) {
          nextServices = [];
        }
      }
    }

    let nextEnvs: EnvName[] = [];
    if (envsUrl !== null) {
      nextEnvs = envsUrl ? (envsUrl.split(",") as EnvName[]) : [];
    } else {
      const saved = localStorage.getItem("opsmind_selected_envs");
      if (saved) {
        try {
          nextEnvs = JSON.parse(saved);
        } catch (e) {
          nextEnvs = [];
        }
      }
    }

    let nextPaused = false;
    if (pausedUrl !== null) {
      nextPaused = pausedUrl === "true";
    } else {
      nextPaused = localStorage.getItem("opsmind_paused") === "true";
    }

    // Compare with current state before updating to avoid loops
    if (JSON.stringify(nextServices) !== JSON.stringify(selectedServices)) {
      setSelectedServicesState(nextServices);
    }
    if (JSON.stringify(nextEnvs) !== JSON.stringify(selectedEnvs)) {
      setSelectedEnvsState(nextEnvs);
    }
    if (nextPaused !== paused) {
      setPausedState(nextPaused);
    }
  }, [searchParams]);

  return {
    selectedServices,
    setSelectedServices: setSelectedServicesState,
    selectedEnvs,
    setSelectedEnvs: setSelectedEnvsState,
    paused,
    setPaused: setPausedState,
  };
}
