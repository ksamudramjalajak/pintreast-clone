import React, { useEffect, useRef, useState } from "react"
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import logo from "../images/logo.png"
import { FaBookmark, FaPlus, FaSearch, FaTimes } from "react-icons/fa";
import { IoIosArrowDown } from "react-icons/io";
import { api, clearSession, getUser, mediaUrl, saveSession } from "../helper"

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [user, setUser] = useState(() => getUser());
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const activeTab = location.pathname === "/" ? (searchParams.get("tab") || "explore") : "";

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    const syncUser = () => setUser(getUser());
    window.addEventListener("pintreast:auth-changed", syncUser);
    return () => window.removeEventListener("pintreast:auth-changed", syncUser);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    api("/api/auth/me")
      .then((data) => {
        saveSession({ user: data.user });
        setUser(data.user);
      })
      .catch(() => {
        clearSession();
        setUser(null);
      });
  }, []);

  useEffect(() => {
    const onOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const search = (event) => {
    event.preventDefault();
    const next = query.trim();
    navigate(next ? `/?q=${encodeURIComponent(next)}` : "/");
  };

  const clearSearch = () => {
    setQuery("");
    if (searchParams.get("q")) {
      navigate("/");
    }
  };

  const goTab = (tab) => {
    if (tab === "following" && !user) {
      navigate("/login");
      return;
    }
    const params = new URLSearchParams();
    if (tab !== "explore") params.set("tab", tab);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    navigate(qs ? `/?${qs}` : "/");
  };

  const logout = () => {
    setMenuOpen(false);
    clearSession();
    setUser(null);
    navigate("/");
  };

  const navBtnClass = (tab) =>
    `rounded-full px-4 py-2.5 text-[15px] font-semibold transition-colors whitespace-nowrap ${
      activeTab === tab
        ? "bg-[#111111] text-white"
        : "text-[#111111] hover:bg-[#efefef]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[80px] max-w-[1600px] items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <Link
          to="/"
          className="flex shrink-0 items-center rounded-full px-2 py-1.5 hover:bg-[#efefef] transition-colors"
          aria-label="Pintreast Home"
        >
          <img className="h-8 w-auto sm:h-9" src={logo} alt="Pintreast" />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <button type="button" className={navBtnClass("explore")} onClick={() => goTab("explore")}>
            Explore
          </button>
          <button type="button" className={navBtnClass("today")} onClick={() => goTab("today")}>
            Today
          </button>
          <button type="button" className={navBtnClass("following")} onClick={() => goTab("following")}>
            Following
          </button>
          <Link
            to={user ? "/createPost" : "/login"}
            className={`rounded-full px-4 py-2.5 text-[15px] font-semibold transition-colors whitespace-nowrap ${
              location.pathname === "/createPost"
                ? "bg-[#111111] text-white"
                : "text-[#111111] hover:bg-[#efefef]"
            }`}
          >
            Create
          </Link>
        </nav>

        <form className="inputBox flex-1 min-w-0 px-3" onSubmit={search}>
          <FaSearch className="shrink-0 text-[15px] text-[#767676]" />
          <input
            className="min-w-0"
            type="text"
            placeholder="Search pins, creators, or topics..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search pins"
          />
          {query && (
            <button
              type="button"
              onClick={clearSearch}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#5f5f5f] hover:bg-[#e2e2e2]"
              aria-label="Clear search"
            >
              <FaTimes className="text-xs" />
            </button>
          )}
        </form>

        <div className="relative flex shrink-0 items-center gap-2" ref={menuRef}>
          {user ? (
            <>
              <Link
                to="/createPost"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#efefef] text-[#111111] hover:bg-[#e2e2e2] md:hidden"
                aria-label="Create Pin"
                title="Create Pin"
              >
                <FaPlus />
              </Link>
              <Link
                to="/profile?tab=saved"
                className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-[#5f5f5f] hover:bg-[#efefef] hover:text-[#111111] transition-colors"
                aria-label="Saved Pins"
                title="Saved Pins"
              >
                <FaBookmark />
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-[#efefef] transition-colors"
                title="Your Profile"
              >
                {user.avatar ? (
                  <img
                    className="h-8 w-8 rounded-full object-cover"
                    src={mediaUrl(user.avatar)}
                    alt={user.name}
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e60023] text-sm font-bold text-white">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hidden lg:inline max-w-[120px] truncate text-sm font-semibold text-[#111111]">
                  {user.name}
                </span>
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="btnNormal">
                Log in
              </Link>
              <Link to="/signup" className="btnPrimary hidden sm:inline-flex">
                Sign up
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#5f5f5f] hover:bg-[#efefef] hover:text-[#111111] transition-colors"
            aria-label="Account menu"
            aria-expanded={menuOpen}
          >
            <IoIosArrowDown className={`transition-transform ${menuOpen ? "rotate-180" : ""}`} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-[54px] z-50 w-60 rounded-2xl border border-gray-100 bg-white p-2 shadow-xl">
              {user ? (
                <>
                  <div className="border-b border-gray-100 px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-[#111111]">{user.name}</p>
                    <p className="truncate text-xs text-[#767676]">@{user.username}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 block rounded-xl px-3 py-2 text-sm font-medium text-[#111111] hover:bg-[#efefef]"
                  >
                    View profile
                  </Link>
                  <Link
                    to="/profile?tab=saved"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-[#111111] hover:bg-[#efefef]"
                  >
                    Saved pins
                  </Link>
                  <Link
                    to="/createPost"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-medium text-[#111111] hover:bg-[#efefef]"
                  >
                    Create pin
                  </Link>
                  <div className="my-1 border-t border-gray-100" />
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#e60023] hover:bg-[#fff0f2]"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#111111] hover:bg-[#efefef]"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#e60023] hover:bg-[#fff0f2]"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile tab strip */}
      <div className="flex items-center gap-1 overflow-x-auto px-4 pb-2.5 md:hidden no-scrollbar">
        <button type="button" className={navBtnClass("explore")} onClick={() => goTab("explore")}>
          Explore
        </button>
        <button type="button" className={navBtnClass("today")} onClick={() => goTab("today")}>
          Today
        </button>
        <button type="button" className={navBtnClass("following")} onClick={() => goTab("following")}>
          Following
        </button>
        <Link
          to={user ? "/createPost" : "/login"}
          className="rounded-full px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#efefef] whitespace-nowrap"
        >
          Create
        </Link>
      </div>
    </header>
  )
}

export default Navbar
