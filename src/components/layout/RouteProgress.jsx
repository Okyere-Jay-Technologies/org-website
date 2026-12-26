import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";

/**
 * Thin brand-colour bar at the top of the viewport while a client-side page change loads.
 * Appears only if the change takes longer than 120 ms, so fast navigations do not flash.
 * Decorative (aria-hidden): the new page's title and focus handling announce the change.
 */
export default function RouteProgress() {
  const router = useRouter();
  const [state, setState] = useState("idle"); // idle | loading | done
  const timer = useRef(null);
  const reset = useRef(null);
  const loading = useRef(false);

  useEffect(() => {
    const start = (url, { shallow } = {}) => {
      if (shallow) return;
      clearTimeout(reset.current);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        loading.current = true;
        setState("loading");
      }, 120);
    };
    const finish = () => {
      clearTimeout(timer.current);
      if (!loading.current) return;
      loading.current = false;
      setState("done");
      reset.current = setTimeout(() => setState("idle"), 400);
    };
    router.events.on("routeChangeStart", start);
    router.events.on("routeChangeComplete", finish);
    router.events.on("routeChangeError", finish);
    return () => {
      router.events.off("routeChangeStart", start);
      router.events.off("routeChangeComplete", finish);
      router.events.off("routeChangeError", finish);
      clearTimeout(timer.current);
      clearTimeout(reset.current);
    };
  }, [router.events]);

  return <div className={`ojt-route-progress is-${state}`} aria-hidden="true" />;
}
