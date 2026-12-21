import { Crosshair, FileText, FolderOpen, PanelsTopLeft, RotateCcw } from "lucide-react";

export function OperationsCabinetFrames() {
  return (
    <>
      <section className="bo-frame" data-case="cabinet" data-frame="1">
        <article className="bo-window bo-wide">
          <h3>
            <PanelsTopLeft /> Cabinet order
          </h3>
          <div
            className="bo-diagram bo-site"
            role="img"
            aria-label="A pipe crosses the space reserved for the cabinet panel"
          >
            <div className="bo-space" />
            <div className="bo-pipe" />
          </div>
          <div className="bo-key">
            <span className="bo-key-space">Cabinet space</span>
            <span className="bo-key-pipe">Pipe</span>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="cabinet" data-frame="2">
        <div className="bo-pair bo-drawings">
          <article className="bo-window">
            <h3>Version 1</h3>
            <p className="bo-small">Original drawing</p>
            <div
              className="bo-diagram bo-blueprint"
              role="img"
              aria-label="Original panel drawing with the opening towards the left"
            >
              <div className="bo-stock bo-notch" />
            </div>
          </article>
          <article className="bo-window">
            <h3>Version 2</h3>
            <p className="bo-small">Revised drawing</p>
            <div
              className="bo-diagram bo-blueprint bo-version-two"
              role="img"
              aria-label="Revised panel drawing with the opening moved right to clear the pipe"
            >
              <div className="bo-stock bo-notch" />
            </div>
            <div className="bo-row">
              <span>Job status</span>
              <strong className="bo-status bo-done">Approved</strong>
            </div>
          </article>
        </div>
      </section>
      <section className="bo-frame" data-case="cabinet" data-frame="3">
        <article className="bo-window">
          <h3>
            <FolderOpen /> Workshop folder
          </h3>
          <div className="bo-note">
            <span className="bo-file">
              <FileText /> Cabinet panel
            </span>
            <strong className="bo-status bo-waiting">Version 1</strong>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="cabinet" data-frame="4">
        <article className="bo-window bo-wide">
          <h3>
            Cutting the panel <span className="bo-status bo-waiting">Version 1</span>
          </h3>
          <div
            className="bo-diagram bo-workbench"
            role="img"
            aria-label="The panel is cut with the opening in the original position"
          >
            <div className="bo-stock bo-notch" />
            <span className="bo-cut-point">
              <Crosshair />
            </span>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="cabinet" data-frame="5">
        <article className="bo-window bo-wide">
          <h3>Panel at fitting</h3>
          <div
            className="bo-diagram bo-fit"
            role="img"
            aria-label="The panel opening is on the left, and the pipe is to its right"
          >
            <div className="bo-stock bo-notch" />
            <div className="bo-pipe" />
          </div>
          <div className="bo-key">
            <span className="bo-key-space">Panel opening</span>
            <span className="bo-key-pipe">Pipe</span>
          </div>
        </article>
      </section>
      <section className="bo-frame" data-case="cabinet" data-frame="6">
        <div className="bo-stack">
          <div className="bo-pair bo-drawings">
            <article className="bo-window">
              <h3>Panel set aside</h3>
              <div
                className="bo-diagram bo-workbench"
                role="img"
                aria-label="The panel cut from the old drawing"
              >
                <div className="bo-stock bo-notch bo-used" />
              </div>
            </article>
            <article className="bo-window">
              <h3>Fresh sheet</h3>
              <div
                className="bo-diagram bo-workbench"
                role="img"
                aria-label="A new uncut sheet of material"
              >
                <div className="bo-stock" />
              </div>
            </article>
          </div>
          <p className="bo-ending">
            <RotateCcw /> Panel needs to be remade
          </p>
        </div>
      </section>
    </>
  );
}
