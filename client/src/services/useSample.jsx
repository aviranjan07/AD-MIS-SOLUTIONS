import { useState, useEffect } from "react";
import { sample } from "./sample";
export function useSample(view, path, read = true) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(read);
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, reload] = useState(0);
  useEffect(() => {
    if (!read) return;
    let active = true;
    sample(view, path)
      .then((next) => {
        if (active) {
          setData(next);
          setFailure("");
        }
      })
      .catch((e) => {
        if (active) setFailure(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [view, path, read, revision]);
  async function save(payload) {
    if (busy) return false;
    setBusy(true);
    setNotice("");
    setFailure("");
    try {
      await sample(view, path, payload);
      setNotice("Saved in this sample.");
      if (read) reload((n) => n + 1);
      else setBusy(false);
      return true;
    } catch (e) {
      setFailure(e.message);
      setBusy(false);
      return false;
    }
  }
  return {
    data,
    busy,
    save,
    feedback: failure ? (
      <p role="alert">
        {failure}{" "}
        {read && (
          <button
            onClick={() => {
              setBusy(true);
              reload((n) => n + 1);
            }}
          >
            Reload records
          </button>
        )}
      </p>
    ) : (
      <p role="status">{busy ? "Loading…" : notice}</p>
    ),
  };
}
