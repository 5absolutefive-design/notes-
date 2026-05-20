import { useState, useRef, useCallback, useEffect, useLayoutEffect } from "react";

const FONTS = [
  "Arial", "Times New Roman", "Courier New", "Georgia", "Verdana",
  "Trebuchet MS", "Comic Sans MS", "Impact", "Palatino", "Garamond",
  "Bookman", "Arial Narrow", "Helvetica"
];

const FONT_SIZES = ["8","9","10","11","12","14","16","18","20","22","24","28","32","36","48","72"];

interface LineData {
  id: string;
  html: string;
  align: "left" | "center" | "right";
}

interface PageData {
  id: string;
  name: string;
  lines: LineData[];
}

function makeLine(html = ""): LineData {
  return { id: crypto.randomUUID(), html, align: "left" };
}

function makePage(index: number): PageData {
  return {
    id: crypto.randomUUID(),
    name: `PAGE ${index}`,
    lines: Array.from({ length: 1000 }, () => makeLine()),
  };
}

function AlignIcon({ type }: { type: "left" | "center" | "right" }) {
  const lines =
    type === "left"
      ? [100, 75, 100, 60]
      : type === "center"
      ? [80, 100, 70, 85]
      : [100, 75, 100, 60];
  return (
    <div className="flex flex-col gap-[3px] w-full items-start">
      {[lines[0], lines[1], lines[2], lines[3]].map((w, i) => {
        const marginLeft =
          type === "center"
            ? `${(100 - w) / 2}%`
            : type === "right"
            ? `${100 - w}%`
            : "0%";
        return (
          <div
            key={i}
            style={{
              width: `${w}%`,
              marginLeft,
              height: 2,
              background: "currentColor",
              borderRadius: 1,
            }}
          />
        );
      })}
    </div>
  );
}

export default function App() {
  const [pages, setPages] = useState<PageData[]>([makePage(1)]);
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [fontName, setFontName] = useState("Arial");
  const [fontSize, setFontSize] = useState("14");
  const [fontColor, setFontColor] = useState("#000000");
  const [lineColor, setLineColor] = useState("#ffff00");
  const [align, setAlign] = useState<"left" | "center" | "right">("left");
  const [isBold, setIsBold] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [isHighlight, setIsHighlight] = useState(false);

  const fontColorRef = useRef<HTMLInputElement>(null);
  const lineColorRef = useRef<HTMLInputElement>(null);

  const currentPage = pages[currentPageIdx];

  const updatePage = useCallback(
    (updater: (p: PageData) => PageData) => {
      setPages((prev) =>
        prev.map((p, i) => (i === currentPageIdx ? updater(p) : p))
      );
    },
    [currentPageIdx]
  );

  const addPage = () => {
    const newPage = makePage(pages.length + 1);
    setPages((prev) => [...prev, newPage]);
    setCurrentPageIdx(pages.length);
  };

  const goToPrev = () => {
    if (currentPageIdx > 0) setCurrentPageIdx((i) => i - 1);
  };

  const goToNext = () => {
    if (currentPageIdx < pages.length - 1) setCurrentPageIdx((i) => i + 1);
  };

  // Executes a document.execCommand on the focused contenteditable
  const exec = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
  };

  const handleBold = () => {
    exec("bold");
    setIsBold((v) => !v);
  };

  const handleUnderline = () => {
    exec("underline");
    setIsUnderline((v) => !v);
  };

  const handleStrikethrough = () => {
    exec("strikeThrough");
    setIsStrikethrough((v) => !v);
  };

  const handleHighlight = () => {
    if (!isHighlight) {
      exec("hiliteColor", lineColor);
    } else {
      exec("hiliteColor", "transparent");
    }
    setIsHighlight((v) => !v);
  };

  const handleFontColor = (color: string) => {
    setFontColor(color);
    exec("foreColor", color);
  };

  const handleLineColor = (color: string) => {
    setLineColor(color);
    if (isHighlight) exec("hiliteColor", color);
  };

  const applyLineColor = () => {
    exec("hiliteColor", lineColor);
    setIsHighlight(true);
  };

  const handleFontName = (name: string) => {
    setFontName(name);
    exec("fontName", name);
  };

  const handleFontSize = (size: string) => {
    setFontSize(size);
    // execCommand fontSize uses 1-7 scale; use inline style instead
    exec("fontSize", "7");
    // Then fix all font-size 7 to actual px
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const spans = document.querySelectorAll('font[size="7"]');
      spans.forEach((el) => {
        (el as HTMLElement).removeAttribute("size");
        (el as HTMLElement).style.fontSize = size + "px";
      });
    }
  };

  const increaseFontSize = () => {
    const idx = FONT_SIZES.indexOf(fontSize);
    if (idx < FONT_SIZES.length - 1) handleFontSize(FONT_SIZES[idx + 1]);
  };

  const decreaseFontSize = () => {
    const idx = FONT_SIZES.indexOf(fontSize);
    if (idx > 0) handleFontSize(FONT_SIZES[idx - 1]);
  };

  const handleAlign = (a: "left" | "center" | "right") => {
    setAlign(a);
    const cmd =
      a === "left"
        ? "justifyLeft"
        : a === "center"
        ? "justifyCenter"
        : "justifyRight";
    exec(cmd);
    // Also update the line's align in state
    // We need to figure out which line is focused - for simplicity we apply globally to selection
  };

  const handleLineInput = (lineId: string, html: string) => {
    updatePage((p) => ({
      ...p,
      lines: p.lines.map((l) => (l.id === lineId ? { ...l, html } : l)),
    }));
  };

  const handleLineKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    lineIdx: number
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const newLine = makeLine();
      updatePage((p) => {
        const lines = [...p.lines];
        lines.splice(lineIdx + 1, 0, newLine);
        return { ...p, lines };
      });
      // Focus new line after render
      setTimeout(() => {
        const el = document.getElementById(`line-${newLine.id}`);
        if (el) {
          el.focus();
          const range = document.createRange();
          range.setStart(el, 0);
          range.collapse(true);
          window.getSelection()?.removeAllRanges();
          window.getSelection()?.addRange(range);
        }
      }, 0);
    } else if (e.key === "Backspace") {
      const target = e.currentTarget;
      if (target.innerText === "" && lineIdx > 0) {
        e.preventDefault();
        updatePage((p) => {
          const lines = p.lines.filter((_, i) => i !== lineIdx);
          return { ...p, lines };
        });
        setTimeout(() => {
          const prevLine = currentPage.lines[lineIdx - 1];
          if (prevLine) {
            const el = document.getElementById(`line-${prevLine.id}`);
            if (el) {
              el.focus();
              const range = document.createRange();
              const textNode =
                el.lastChild || el;
              range.selectNodeContents(textNode);
              range.collapse(false);
              window.getSelection()?.removeAllRanges();
              window.getSelection()?.addRange(range);
            }
          }
        }, 0);
      }
    }
  };

  const handleFontNameInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFontName(e.target.value);
  };

  const handleFontSizeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFontSize(val);
    if (val && !isNaN(Number(val))) {
      handleFontSize(val);
    }
  };

  const tabBarRef = useRef<HTMLDivElement>(null);

  const scrollTabs = (dir: "left" | "right") => {
    if (tabBarRef.current) {
      tabBarRef.current.scrollBy({ left: dir === "left" ? -120 : 120, behavior: "smooth" });
    }
  };

  // Scroll active tab into view when page changes
  useLayoutEffect(() => {
    const bar = tabBarRef.current;
    if (!bar) return;
    const activeTab = bar.children[currentPageIdx] as HTMLElement | undefined;
    if (activeTab) activeTab.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [currentPageIdx]);

  return (
    <div className="flex flex-col h-screen bg-gray-200">
      {/* Page tab bar */}
      <div
        style={{ background: "#111", display: "flex", alignItems: "center", height: 36, flexShrink: 0 }}
      >
        {/* Scroll left */}
        <button
          onClick={() => scrollTabs("left")}
          data-testid="btn-scroll-tabs-left"
          style={{
            color: "#fff", background: "transparent", border: "none",
            padding: "0 8px", cursor: "pointer", fontSize: 16, height: "100%",
            display: "flex", alignItems: "center", flexShrink: 0,
          }}
        >
          &#8249;
        </button>
        {/* Tabs */}
        <div
          ref={tabBarRef}
          style={{
            flex: 1, display: "flex", alignItems: "center",
            overflowX: "hidden", height: "100%",
          }}
        >
          {pages.map((page, idx) => (
            <div
              key={page.id}
              onClick={() => setCurrentPageIdx(idx)}
              data-testid={`tab-page-${idx}`}
              style={{
                padding: "0 18px",
                height: "100%",
                display: "flex",
                alignItems: "center",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: 12,
                letterSpacing: "0.06em",
                color: idx === currentPageIdx ? "#fff" : "#aaa",
                background: idx === currentPageIdx ? "#333" : "transparent",
                borderRight: "1px solid #333",
                flexShrink: 0,
                userSelect: "none",
                transition: "background 0.1s",
              }}
            >
              {page.name}
            </div>
          ))}
        </div>
        {/* Scroll right */}
        <button
          onClick={() => scrollTabs("right")}
          data-testid="btn-scroll-tabs-right"
          style={{
            color: "#fff", background: "transparent", border: "none",
            padding: "0 8px", cursor: "pointer", fontSize: 16, height: "100%",
            display: "flex", alignItems: "center", flexShrink: 0,
          }}
        >
          &#8250;
        </button>
        {/* New page button */}
        <button
          onClick={addPage}
          data-testid="btn-new-page"
          style={{
            color: "#fff", background: "#222", border: "none", borderLeft: "1px solid #444",
            padding: "0 16px", cursor: "pointer", fontWeight: 700, fontSize: 12,
            height: "100%", display: "flex", alignItems: "center", gap: 6,
            letterSpacing: "0.05em", flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> NEW PAGE
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-gray-100 border-b border-gray-300 px-2 py-1.5 flex items-center gap-2 flex-wrap">
        {/* Left group: file controls */}
        <div className="flex gap-1 items-center">
          {/* Save icon */}
          <button
            className="toolbar-btn"
            title="Save"
            data-testid="btn-save"
            onClick={() => {}}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
              <polyline points="17 21 17 13 7 13 7 21"/>
              <polyline points="7 3 7 8 15 8"/>
            </svg>
          </button>
          {/* Open icon */}
          <button
            className="toolbar-btn"
            title="Open"
            data-testid="btn-open"
            onClick={() => {}}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
            </svg>
          </button>
        </div>

        {/* Divider */}
        <div className="w-px h-8 bg-gray-300" />

        {/* Middle group: font + formatting */}
        <div className="flex flex-col gap-1">
          {/* Row 1: font name, size, A+ A- */}
          <div className="flex items-center gap-1">
            <div className="relative">
              <input
                list="font-list"
                className="toolbar-input"
                style={{ width: 120 }}
                value={fontName}
                onChange={handleFontNameInput}
                onBlur={() => handleFontName(fontName)}
                data-testid="input-font-name"
                placeholder="font name"
              />
              <datalist id="font-list">
                {FONTS.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </div>
            <input
              type="number"
              className="toolbar-input"
              style={{ width: 54 }}
              value={fontSize}
              min={1}
              max={200}
              onChange={handleFontSizeInput}
              data-testid="input-font-size"
              placeholder="size"
            />
            <button
              className="toolbar-btn font-bold text-base"
              onClick={increaseFontSize}
              title="Increase font size"
              data-testid="btn-font-size-increase"
            >
              A+
            </button>
            <button
              className="toolbar-btn font-semibold text-sm"
              onClick={decreaseFontSize}
              title="Decrease font size"
              data-testid="btn-font-size-decrease"
            >
              A-
            </button>
          </div>
          {/* Row 2: B U S H, font color, line color */}
          <div className="flex items-center gap-1">
            <button
              className={`toolbar-btn font-bold text-base ${isBold ? "active" : ""}`}
              onClick={handleBold}
              title="Bold"
              data-testid="btn-bold"
            >
              B
            </button>
            <button
              className={`toolbar-btn underline font-semibold ${isUnderline ? "active" : ""}`}
              onClick={handleUnderline}
              title="Underline"
              data-testid="btn-underline"
            >
              U
            </button>
            <button
              className={`toolbar-btn line-through font-semibold ${isStrikethrough ? "active" : ""}`}
              onClick={handleStrikethrough}
              title="Strikethrough"
              data-testid="btn-strikethrough"
            >
              <span className="line-through">U</span>
            </button>
            <button
              className={`toolbar-btn font-semibold border ${isHighlight ? "active" : "border-gray-400"}`}
              onClick={handleHighlight}
              title="Highlight"
              data-testid="btn-highlight"
              style={{ border: "2px solid #888" }}
            >
              U
            </button>

            {/* Font color */}
            <button
              className="color-btn border border-gray-400"
              onClick={() => fontColorRef.current?.click()}
              title="Font color"
              data-testid="btn-font-color"
            >
              <span className="text-xs font-semibold">font color</span>
              <div className="color-indicator" style={{ background: fontColor }} />
            </button>
            <input
              ref={fontColorRef}
              type="color"
              value={fontColor}
              onChange={(e) => handleFontColor(e.target.value)}
              style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
              data-testid="input-font-color"
            />

            {/* Line/highlight color */}
            <button
              className="color-btn border border-gray-400"
              onClick={() => lineColorRef.current?.click()}
              title="Line/highlight color"
              data-testid="btn-line-color"
            >
              <span className="text-xs font-semibold">line color</span>
              <div className="color-indicator" style={{ background: lineColor }} />
            </button>
            <input
              ref={lineColorRef}
              type="color"
              value={lineColor}
              onChange={(e) => handleLineColor(e.target.value)}
              style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
              data-testid="input-line-color"
            />
          </div>
        </div>

        {/* Divider */}
        <div className="w-px h-20 bg-gray-300" />

        {/* Right group: alignment */}
        <div className="flex flex-col gap-1">
          {(["left", "center", "right"] as const).map((a) => (
            <button
              key={a}
              className={`align-btn ${align === a ? "bg-blue-100 border border-blue-400" : "border border-transparent hover:bg-gray-200"}`}
              onClick={() => handleAlign(a)}
              title={`Align ${a}`}
              data-testid={`btn-align-${a}`}
            >
              <AlignIcon type={a} />
            </button>
          ))}
        </div>
      </div>

      {/* Page name panel — full width bar */}
      <div
        style={{
          background: "#f0f0f0",
          borderTop: "1px solid #999",
          borderBottom: "2px solid #888",
          display: "flex",
          alignItems: "center",
          flexShrink: 0,
          width: "100%",
          minHeight: 30,
        }}
      >
        <span style={{ fontSize: 11, color: "#888", paddingLeft: 8, paddingRight: 4, whiteSpace: "nowrap", userSelect: "none" }}>
          Page:
        </span>
        <input
          type="text"
          value={currentPage.name}
          onChange={(e) => {
            const val = e.target.value;
            setPages((prev) =>
              prev.map((p, i) => i === currentPageIdx ? { ...p, name: val } : p)
            );
          }}
          data-testid="input-page-name"
          placeholder="Enter page name..."
          style={{
            flex: 1,
            border: "none",
            outline: "none",
            padding: "4px 8px",
            fontSize: 13,
            fontWeight: 700,
            background: "transparent",
            color: "#111",
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        />
      </div>

      {/* Editor area */}
      <div className="flex-1 overflow-auto bg-white">
        <div className="min-h-full">
          {currentPage.lines.map((line, lineIdx) => (
            <div key={line.id} className="editor-line" data-testid={`line-${lineIdx}`}>
              <div className="line-number">{lineIdx + 1}</div>
              <div
                id={`line-${line.id}`}
                className="line-content"
                contentEditable
                suppressContentEditableWarning
                data-testid={`line-content-${lineIdx}`}
                style={{
                  textAlign: line.align,
                  fontFamily: fontName,
                }}
                onInput={(e) =>
                  handleLineInput(line.id, (e.target as HTMLDivElement).innerHTML)
                }
                onKeyDown={(e) => handleLineKeyDown(e, lineIdx)}
                dangerouslySetInnerHTML={{ __html: line.html }}
              />
            </div>
          ))}
          {/* Extra space at bottom */}
          <div style={{ minHeight: 200 }} />
        </div>
      </div>
    </div>
  );
}
