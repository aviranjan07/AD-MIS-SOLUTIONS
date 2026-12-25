import { useEffect, useState,useRef } from "react";
import { courses } from "./courses";
import { track } from "../services/traffic";
import { downloadText } from "../services/sample";
import "../index.css";
import "./workspace.css";
const key = "ad.academy.v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
function Lesson({ course, progress, index, update, go }) {
  const [title, body, task, answer, hint] = course.lessons[index];
  const [fail, setFail] = useState(false);
  const passed = index < progress.done;
  return (
    <article className="panel">
      <small>
        Lesson {index + 1} / {course.lessons.length}
      </small>
      <h2>{title}</h2>
      <p>{body}</p>
      <label>
        My notes
        <textarea
          value={progress.notes?.[index] || ""}
          maxLength={2000}
          onChange={(e) =>
            update({ notes: { ...progress.notes, [index]: e.target.value } })
          }
        />
      </label>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = new FormData(e.currentTarget)
            .get("answer")
            .trim()
            .toLowerCase();
          if (value !== answer.toLowerCase()) {
            setFail(true);
            return;
          }
          setFail(false);
          if (!passed)
            update({
              done: index + 1,
              completed:
                index + 1 === course.lessons.length
                  ? new Date().toISOString()
                  : null,
            });
        }}
      >
        <label>
          {task}
          <input required name="answer" maxLength={100} autoComplete="off" />
        </label>
        <button>Check answer</button>
        {fail ? (
          <p role="alert">Try again. {hint}</p>
        ) : (
          passed && <p role="status">Passed · {answer}</p>
        )}
      </form>
      <div className="row">
        {index > 0 && (
          <button onClick={() => go(index - 1)}>Previous lesson</button>
        )}
        {passed && index + 1 < course.lessons.length && (
          <button onClick={() => go(index + 1)}>Next lesson</button>
        )}
      </div>
    </article>
  );
}
export default function Academy({learning}={}) {
  const queue=useRef(Promise.resolve())
  const available=learning?courses.filter(c=>learning.ids.includes(c.id)):courses
  const [records, setRecords] = useState(()=>learning?learning.records:read());
  const [path, setPath] = useState(location.hash.slice(1));
  const [filter, setFilter] = useState("");
  const [mine, setMine] = useState(false);
  const [issue, setIssue] = useState(false);
  useEffect(() => {
    document.title = "Academy | ADSolutions";
    if(!learning)track();
    const change = () => {
      setPath(location.hash.slice(1));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [learning]);
  const [id, part] = path.split("/");
  const course = available.find((c) => c.id === id);
  const progress = records[id];
  const go = (i) => location.assign("#" + id + "/" + i);
  function update(values) {
    const next = {
      ...records,
      [id]: values ? { ...progress, ...values } : undefined,
    };
    setRecords(next);
    if(learning){queue.current=queue.current.then(()=>learning.write(id,next[id]||null)).catch(()=>setIssue(true));return}
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setIssue(false);
    } catch {
      setIssue(true);
    }
  }
  const list = available.filter(
    (c) =>
      (!mine || records[c.id]) &&
      (c.title + " " + c.tool).toLowerCase().includes(filter.toLowerCase()),
  );
  const index =
    course && progress
      ? Math.min(
          progress.done,
          course.lessons.length - 1,
          /^\d+$/.test(part) ? Number(part) : progress.done,
        )
      : 0;
  return (
    <div className="desk learning">
      {!learning&&<header className="desk-top">
        <a href="/">
          ADS<span>olutions</span>
        </a>
        <nav>
          <a href="#courses">Course library</a>
          <a href="/#contact">Ask about training</a>
          <a href="/">Website</a>
        </nav>
      </header>}
      <main className="board">
        <small>ADSolutions Academy · Self-paced</small>
        {issue && (
          <p role="alert">
            Some progress could not be saved. Keep a copy of your notes.
          </p>
        )}
        {!course ? (
          <>
            <h1>Practice the work.</h1>
            <p>
              {available.length} short courses ·{" "}
              {available.filter((c) => records[c.id]?.completed).length}{" "}
              completed. {learning?"Progress is private to this sample learner.":"Progress and notes are stored in this browser."}
            </p>
            <div className="inputs">
              <label>
                Search by skill or tool
                <input
                  type="search"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </label>
              <button aria-pressed={mine} onClick={() => setMine(!mine)}>
                {mine ? "Show all courses" : "My courses"}
              </button>
            </div>
            <div className="cards">
              {list.map((c) => (
                <article className="panel" key={c.id}>
                  <small>{c.tool}</small>
                  <h2>{c.title}</h2>
                  <p>{c.intro}</p>
                  <progress
                    max={c.lessons.length}
                    value={records[c.id]?.done || 0}
                  />
                  <p>
                    {records[c.id]?.done || 0} / {c.lessons.length} passed
                  </p>
                  <a className="cta" href={"#" + c.id}>
                    {records[c.id]?.completed
                      ? "Review course"
                      : records[c.id]
                        ? "Resume course"
                        : "View course"}
                  </a>
                </article>
              ))}
            </div>
            {!list.length && (
              <p>No matches. Clear the search or show all courses.</p>
            )}
          </>
        ) : (
          <>
            <h1>{course.title}</h1>
            <p>
              {course.intro} · {course.tool}
            </p>
            {!progress ? (
              <section className="panel">
                <h2>What you’ll learn</h2>
                {course.lessons.map(([title], i) => (
                  <p key={title}>
                    {i + 1} · {title}
                  </p>
                ))}
                <button
                  onClick={() => {
                    update({ done: 0, notes: {} });
                    if(!learning)track("Course started");
                    go(0);
                  }}
                >
                  Start free course
                </button>
              </section>
            ) : (
              <>
                <div className="row">
                  {course.lessons.map(([title], i) => (
                    <button
                      disabled={i > progress.done}
                      key={title}
                      aria-pressed={index === i}
                      onClick={() => go(i)}
                    >
                      {i < progress.done ? "✓ " : ""}
                      {title}
                    </button>
                  ))}
                </div>
                {progress.completed && (
                  <div className="metric">
                    <h2>Course completed</h2>
                    <p>
                      All checks passed ·{" "}
                      {new Date(progress.completed).toLocaleDateString("en-IN")}
                    </p>
                    <button
                      onClick={() =>
                        downloadText(
                          course.id + "-completion.txt",
                          [
                            "ADSolutions Academy",
                            "Self-study completion record",
                            course.title,
                            progress.completed,
                            "All lesson checks passed. Locally generated, unverified.",
                            ...course.lessons.map(
                              ([title], i) =>
                                title + " — " + (progress.notes[i] || ""),
                            ),
                          ].join("\n"),
                        )
                      }
                    >
                      Download completion & notes
                    </button>
                  </div>
                )}
                <Lesson
                  key={id + index}
                  {...{ index, course, progress, go, update }}
                />
                <div className="row">
                  <a href="#courses">Back to library</a>
                  <button
                    onClick={() => {
                      if (confirm("Erase this course’s progress and notes?")) {
                        update(null);
                        location.assign("#" + id);
                      }
                    }}
                  >
                    Reset course
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
