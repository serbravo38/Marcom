import { useState, useEffect, useCallback } from "react";

export interface GlobalFilterState {
  selectedConvenioId: string;
  selectedConvenioName: string;
  globalSearchQuery: string;
}

const STORAGE_KEY = "marcom_global_filter_v1";
const EVENT_NAME = "marcom:global-filter-change";

const getInitialState = (): GlobalFilterState => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        selectedConvenioId: parsed.selectedConvenioId || "",
        selectedConvenioName: parsed.selectedConvenioName || "",
        globalSearchQuery: parsed.globalSearchQuery || "",
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    selectedConvenioId: "",
    selectedConvenioName: "",
    globalSearchQuery: "",
  };
};

let currentState: GlobalFilterState = getInitialState();

const broadcastChange = (nextState: GlobalFilterState) => {
  currentState = nextState;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent<GlobalFilterState>(EVENT_NAME, { detail: nextState }));
};

export const setGlobalConvenioFilter = (convenioId: string, convenioName: string) => {
  broadcastChange({
    ...currentState,
    selectedConvenioId: convenioId,
    selectedConvenioName: convenioName,
  });
};

export const setGlobalSearch = (query: string) => {
  broadcastChange({
    ...currentState,
    globalSearchQuery: query,
  });
};

export const clearGlobalFilters = () => {
  broadcastChange({
    selectedConvenioId: "",
    selectedConvenioName: "",
    globalSearchQuery: "",
  });
};

export const useGlobalFilter = () => {
  const [filter, setFilter] = useState<GlobalFilterState>(() => currentState);

  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<GlobalFilterState>;
      if (customEvent.detail) {
        setFilter(customEvent.detail);
      } else {
        setFilter( getInitialState() );
      }
    };
    window.addEventListener(EVENT_NAME, handler);
    return () => window.removeEventListener(EVENT_NAME, handler);
  }, []);

  const setSelectedConvenio = useCallback((id: string, name: string) => {
    setGlobalConvenioFilter(id, name);
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setGlobalSearch(query);
  }, []);

  const clearAll = useCallback(() => {
    clearGlobalFilters();
  }, []);

  return {
    selectedConvenioId: filter.selectedConvenioId,
    selectedConvenioName: filter.selectedConvenioName,
    globalSearchQuery: filter.globalSearchQuery,
    setSelectedConvenio,
    setSearchQuery,
    clearAll,
  };
};
