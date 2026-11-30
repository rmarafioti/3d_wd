// AbilitiesAside (site owner): the Abilities panel on every /dashboard route, each website's
// abilities with their pills and a ⋮ menu of what each ability's state allows.

"use client";

import { useState } from "react";
import { GoTriangleDown, GoTriangleRight } from "react-icons/go";
import { useAbilities } from "../../../_hooks/useAbilities";
import {
  ABILITY_KINDS,
  ABILITY_PILL_TONES,
  abilityPillLabel,
  abilityRequestCopy,
  findAbility,
} from "../../../_lib/abilities";
import AbilityInfo from "./AbilityInfo";
import AbilityRequestDialog from "./AbilityRequestDialog";
import FrameDialog from "./FrameDialog";
import ActionsMenu from "../../controls/ActionsMenu";
import ConfirmDialog from "../../dialogs/ConfirmDialog";
import MessageDialog from "../../dialogs/MessageDialog";
import Pill from "../../controls/Pill";

import asideStyles from "../../../_styling/accountsAside.module.css";
import styles from "../../../_styling/abilitiesAside.module.css";

// How long the backend keeps a removed ability's galleries or staff profiles before their images
// are deleted (docs/api.md → Notes, Abilities): adding it back within this time restores them.
const RESTORE_DAYS = 30;

// The last day the removed galleries or profiles can be brought back, as a local date ("December 2, 2026").
function restoreByDate() {
  const date = new Date(Date.now() + RESTORE_DAYS * 24 * 60 * 60 * 1000);
  return date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// Remove's confirmation: what goes with the ability, and until when adding it back restores it.
function removeMessage(kind) {
  const [items, label] =
    kind === "staffProfiles"
      ? ["staff profiles", "Staff Profiles"]
      : ["galleries", "Photo Galleries"];
  return `Your ${items} will be hidden now and deleted for good after ${RESTORE_DAYS} days. Add ${label} again before ${restoreByDate()} to get them back.`;
}

export default function AbilitiesAside({ websites, onChange }) {
  const abilities = useAbilities();
  const [open, setOpen] = useState(false);
  // The aside owns its requests and their dialogs, as AccountsAside owns Link a Website, so they
  // stay open if the panel closes.
  // The ability whose Remove confirmation is open, or null.
  const [removing, setRemoving] = useState(null);
  // The website Staff Profiles is being added to, while its shape is asked, or null.
  const [addingStaffTo, setAddingStaffTo] = useState(null);
  // The posts or staff profiles request form being edited, { website, ability }, or null.
  const [editingRequest, setEditingRequest] = useState(null);
  // A failed request's message, held only while its dialog is open.
  const [actionError, setActionError] = useState(null);

  const ToggleIcon = open ? GoTriangleDown : GoTriangleRight;

  async function run(request) {
    try {
      await request();
      onChange();
    } catch (err) {
      setActionError(err.message);
    }
  }

  // The edit is saved, which puts the ability back to requested: the refetch moves its pill.
  function handleRequestEdited() {
    setEditingRequest(null);
    onChange();
  }

  // The confirm dialog closes first, like Delete Post's.
  function confirmRemove() {
    const ability = removing;
    setRemoving(null);
    run(() => abilities.remove(ability.id));
  }

  // Staff Profiles is added once its photos' shape is picked; the dialog stays open on a failure.
  async function addStaffProfiles(frame) {
    await abilities.add(addingStaffTo.id, "staffProfiles", frame);
    setAddingStaffTo(null);
    onChange();
  }

  // What the ability's state allows (docs/flows.md → Abilities aside). An empty list shows no ⋮.
  // Add and Turn On / Off save straight away, since each is undone in one motion (Staff Profiles
  // asks its photos' shape first); Remove deletes the website's galleries or profiles, so it asks
  // first.
  function menuItems(website, entry, ability) {
    if (!ability) {
      return [
        {
          label: "+ Add",
          onClick:
            entry.kind === "staffProfiles"
              ? () => setAddingStaffTo(website)
              : () => run(() => abilities.add(website.id, entry.kind)),
        },
      ];
    }
    const items = [];
    // The posts' and staff profiles' form is the ability's; each gallery's is edited on its page.
    if (entry.kind !== "galleries" && ability.requestedAt) {
      items.push({
        label: "Edit placement",
        onClick: () => setEditingRequest({ website, ability }),
      });
    }
    if (ability.status === "live") {
      items.push({
        label: ability.turnedOn ? "Turn Off" : "Turn On",
        onClick: () =>
          run(() => abilities.setTurnedOn(ability.id, !ability.turnedOn)),
      });
    }
    if (entry.removable) {
      items.push({ label: "Remove", onClick: () => setRemoving(ability) });
    }
    return items;
  }

  return (
    <aside
      aria-label="Abilities"
      className={`${asideStyles.aside} ${open ? asideStyles.open : asideStyles.closed}`}
    >
      {/* aria-label keeps the name "Abilities" at phone width, where the text is hidden while closed. */}
      <button
        type="button"
        aria-label="Abilities"
        aria-expanded={open}
        aria-controls="abilities-panel"
        onClick={() => setOpen((current) => !current)}
        className={asideStyles.toggle}
      >
        <ToggleIcon aria-hidden="true" />
        <span className={asideStyles.toggleText}>Abilities</span>
      </button>

      {open && (
        <div id="abilities-panel" className={asideStyles.panel}>
          {websites.map((website) => (
            <section key={website.id} className={styles.website}>
              <h2
                className={`${styles.websiteHeader} ${asideStyles.fullWidth}`}
              >
                Website: {website.websiteName}
              </h2>
              <ul className={styles.abilityList}>
                {ABILITY_KINDS.map((entry) => {
                  const ability = findAbility(website, entry.kind);
                  const items = menuItems(website, entry, ability);
                  const pillLabel = abilityPillLabel(ability, {
                    prompts: true,
                  });
                  return (
                    <li
                      key={entry.kind}
                      className={`${styles.ability} ${styles.abilityRow} ${asideStyles.fullWidth}`}
                    >
                      {/* The "i" inside the name's cell, so it sits just before the name; the name
                          keeps a span of its own text. */}
                      {/* The name on one line, its pills beside it while they fit, else under it. */}
                      <span className={styles.abilityMain}>
                        <span className={styles.abilityName}>
                          <AbilityInfo label={entry.label} info={entry.info} />
                          <span>{entry.label}</span>
                        </span>
                        <span className={styles.abilityPills}>
                          <Pill
                            label={pillLabel}
                            tone={ABILITY_PILL_TONES[pillLabel]}
                          />
                          {/* Posts or staff profiles waiting to be placed: a second pill only
                              then, since once the admin sets them live the status pill already
                              reads "live". Each gallery's placement is on its page and its gallery
                              table row. */}
                          {entry.kind !== "galleries" &&
                            ability?.placement === "requested" && (
                              <Pill label="requested" tone="purple" />
                            )}
                        </span>
                      </span>
                      {/* Always there, empty without a ⋮, so every row's pill lines up. */}
                      <span className={styles.menu}>
                        {items.length > 0 && (
                          <ActionsMenu
                            label={`Actions for ${entry.label} on ${website.websiteName}`}
                            items={items}
                          />
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {removing && (
        <ConfirmDialog
          message={removeMessage(removing.kind)}
          confirmLabel="Remove"
          onConfirm={confirmRemove}
          onClose={() => setRemoving(null)}
        />
      )}
      {addingStaffTo && (
        <FrameDialog
          websiteName={addingStaffTo.websiteName}
          onAdd={addStaffProfiles}
          onCancel={() => setAddingStaffTo(null)}
        />
      )}
      {editingRequest && (
        <AbilityRequestDialog
          {...abilityRequestCopy(
            editingRequest.website,
            editingRequest.ability.kind,
          )}
          initialNote={editingRequest.ability.requestNote}
          onSubmit={(requestNote) =>
            abilities.editRequest(editingRequest.ability.id, requestNote)
          }
          onSent={handleRequestEdited}
          onCancel={() => setEditingRequest(null)}
        />
      )}
      {actionError && (
        <MessageDialog
          message={actionError}
          onClose={() => setActionError(null)}
        />
      )}
    </aside>
  );
}
