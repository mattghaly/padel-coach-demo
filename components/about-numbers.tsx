export function AboutNumbers() {
  return (
    <details className="about" id="about-numbers">
      <summary>About these numbers</summary>
      <div>
        <p><strong>The sessions are invented.</strong> A computer program made them, and they were chosen so that a trend is visible. They do not show that a real player improved.</p>
        <p><strong>Position only.</strong> The system knows in which of 12 zones the player stood. It cannot see technique, shot choice, timing, scores or who won a point.</p>
        <p><strong>Accuracy of the zone detection.</strong> In a test on court, the zone was right about 85% of the time, and the front or back half about 97.7%. That test was optimistic: it used the same standing spots and the same visit as the training data. Real play may be less accurate. The invented sessions also contain some wrong zones on purpose.</p>
        <p><strong>&quot;Attacking&quot; and &quot;defending&quot; are names for places.</strong> A player at the net can still be defending.</p>
        <p><strong>Why two front half numbers can differ a little.</strong> The headline counts a move to the other half only after the player stays there for 2 seconds. The depth chart counts every second by its zone.</p>
        <p><strong>Longest stay.</strong> A second without a reading ends a stay, so the real longest stay can be longer.</p>
        <p><strong>Where the suggestions come from.</strong> Fixed rules look for things that stand out, such as 40% or less in the front half, or 40 seconds or more at the back. These limits were chosen for this demo; they do not come from research.</p>
      </div>
    </details>
  );
}
