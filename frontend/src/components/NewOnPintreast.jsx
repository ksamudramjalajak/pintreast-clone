import React, { useCallback, useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import Card from "./Card"
import { api, getUser, PIN_CATEGORIES } from "../helper"

const TAB_TITLES = {
  explore: "What's New on Pintreast",
  today: "Today's Top Inspiration",
  following: "From Creators You Follow",
};

const NewOnPintreast = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const tab = searchParams.get("tab") || "explore";
  const category = searchParams.get("category") || "All";
  const [posts, setPosts] = useState([]);
  const [status, setStatus] = useState("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const user = getUser();

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (tab && tab !== "explore") params.set("tab", tab);
    if (category && category !== "All") params.set("category", category);
    const qs = params.toString();
    const path = qs ? `/api/posts?${qs}` : "/api/posts";

    api(path)
      .then((data) => {
        if (!cancelled) {
          setPosts(data.posts || []);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [query, tab, category, reloadKey]);

  const selectCategory = (nextCategory) => {
    const next = new URLSearchParams(searchParams);
    if (nextCategory === "All") {
      next.delete("category");
    } else {
      next.set("category", nextCategory);
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  const handlePostUpdated = useCallback((updated) => {
    setPosts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }, []);

  const heading = query
    ? `Results for "${query}"`
    : TAB_TITLES[tab] || TAB_TITLES.explore;

  return (
    <main className="mx-auto max-w-[1600px] px-4 pb-16 pt-4 sm:px-6 lg:px-10">
      <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        {PIN_CATEGORIES.map((item) => {
          const active = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => selectCategory(item)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[#111111] text-white"
                  : "bg-[#efefef] text-[#111111] hover:bg-[#e2e2e2]"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#111111] sm:text-2xl">{heading}</h1>
        {status === "ready" && (
          <span className="text-sm font-medium text-[#767676]">
            {posts.length} {posts.length === 1 ? "pin" : "pins"}
          </span>
        )}
      </div>

      {status === "loading" && (
        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
          {[220, 300, 260, 340, 240, 290, 250, 320].map((height, idx) => (
            <div key={idx} className="mb-5 break-inside-avoid">
              <div
                className="w-full animate-pulse rounded-2xl bg-[#efefef]"
                style={{ height: `${height}px` }}
              />
              <div className="mt-2 h-3.5 w-3/4 animate-pulse rounded bg-[#efefef]" />
              <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-[#efefef]" />
            </div>
          ))}
        </div>
      )}

      {status === "error" && (
        <div className="mx-auto mt-12 max-w-md rounded-3xl border border-gray-100 bg-[#f9f9f9] p-8 text-center">
          <p className="text-lg font-semibold text-[#111111]">Could not load pins</p>
          <p className="mt-2 text-sm text-[#5f5f5f]">
            Make sure the backend server is running on port 3000 and try again.
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="btnPrimary mt-5"
          >
            Retry
          </button>
        </div>
      )}

      {status === "ready" && posts.length === 0 && (
        <div className="mx-auto mt-12 max-w-md rounded-3xl border border-gray-100 bg-[#f9f9f9] p-8 text-center">
          <p className="text-lg font-semibold text-[#111111]">No pins found</p>
          <p className="mt-2 text-sm text-[#5f5f5f]">
            {tab === "following"
              ? "Follow creators or explore pins to populate your Following feed."
              : "Try another search term or explore all categories."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {(query || category !== "All" || tab !== "explore") && (
              <button type="button" onClick={resetFilters} className="btnNormal">
                Show all pins
              </button>
            )}
            <Link to={user ? "/createPost" : "/login"} className="btnPrimary">
              Create a Pin
            </Link>
          </div>
        </div>
      )}

      {status === "ready" && posts.length > 0 && (
        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 xl:columns-5">
          {posts.map((post) => (
            <Card key={post.id} post={post} onPostUpdated={handlePostUpdated} />
          ))}
        </div>
      )}
    </main>
  )
}

export default NewOnPintreast
