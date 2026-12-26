import { applyLevelGain } from "../../module/actor/pokemon/training.js";
import { localize } from "../../module/i18n.js";
import { activateUndo } from "../../module/moves/outcomes.js";

/** Jet d'Entraînement: once a gain is taken, the card says which instead of the button. */
function showTrainingGain($html, gain) {
    $html.find(".training-gain").replaceWith(`<p class="training-gain" style="margin:2px 0;"><em>${gain}</em></p>`);
}

export const RenderChatMessage = {
    listen() {
        Hooks.on("renderChatMessageHTML", async (message, html) => {
            // Only handle PTU chat messages
            if (!(message instanceof CONFIG.PTU.ChatMessage.documentClass)) return;

            const $html = $(html);
            activateUndo(message, html);

            // Add tooltipster to tooltip tags
            $html.find('.tag.tooltip').tooltipster({
                theme: `tooltipster-shadow ball-themes default`,
                position: 'top'
            });

            // Handle specific message types
            if (message instanceof CONFIG.PTU.ChatMessage.documentClasses.damage) {
                await message.renderDamageHTML($html);
            } else if (message instanceof CONFIG.PTU.ChatMessage.documentClasses.attack) {
                await message.renderAttackHTML($html);
            }

            // Handle button actions for base ChatMessagePTU
            $html.find(".buttons .button[data-action]").on("click", async event => {
                event.preventDefault();

                const $button = $(event.currentTarget);
                const action = $button.data("action");

                switch (action) {
                    // Jet d'Entraînement réussi: [NIVEAU], once.
                    case "training-level": {
                        // message.actor reads attack flags only: the Pokémon is the roll's origin.
                        const origin = message.flags.pe?.origin?.actor;
                        const actor = origin ? await fromUuid(origin) : ChatMessage.getSpeakerActor(message.speaker);
                        if (!actor) return;
                        if (!game.user.isGM && !actor.isOwner) return;
                        if (message.flags.pe?.training?.gain) return;
                        if (!message.isOwner) {
                            ui.notifications.warn(localize("PTU.Epopee.Training.NotAuthor"));
                            return;
                        }

                        $button.prop("disabled", true);
                        const gain = await applyLevelGain(actor);
                        showTrainingGain($html, gain);
                        return await message.update({ "flags.pe.training.gain": gain });
                    }
                    case "damage": {
                        const { actor } = message;
                        if (!actor) return;
                        if (!game.user.isGM && !actor.isOwner) return;

                        const attack = message.attack;
                        if (!attack) return;

                        const options = actor.getRollOptions(["all", "attack-roll"]);

                        const rollArgs = { event, options, rollResult: message.context.rollResult ?? null, };

                        return attack.damage?.(rollArgs);
                    }
                    case "revert-damage": {
                        const appliedDamageFlag = message.flags.pe?.appliedDamage;
                        if (!appliedDamageFlag) return;

                        const actorOrToken = await fromUuid(appliedDamageFlag.uuid);
                        const actor = actorOrToken.actor ?? (actorOrToken instanceof Actor) ? actorOrToken : null;
                        if (!actor) return;
                        await actor.undoDamage(appliedDamageFlag);

                        $html.find("span.statements").addClass("reverted");
                        $html.find(".buttons .button[data-action='revert-damage']").remove();
                        return await message.update({ "flags.pe.appliedDamage.isReverted": true });
                    }
                }
            });

            // Jet d'Entraînement whose gain was already taken
            if (message.flags.pe?.training?.gain) showTrainingGain($html, message.flags.pe.training.gain);

            // Handle reverted damage display
            if (message.flags.pe?.appliedDamage && message.flags.pe.appliedDamage?.isReverted) {
                $html.find("span.statements").addClass("reverted");
                $html.find(".buttons .button[data-action='revert-damage']").remove();
            }

            // Handle IWR tooltips
            if (message.flags.pe?.appliedDamage) {
                const iwrInfo = $html.find(".iwr")[0];
                if (iwrInfo) {
                    const iwrApplications = (() => {
                        try {
                            const parsed = JSON.parse(iwrInfo?.dataset.applications ?? "null");
                            return Array.isArray(parsed) &&
                                parsed.every(
                                    (a) =>
                                        a instanceof Object &&
                                        "category" in a &&
                                        typeof a.category === "string" &&
                                        "type" in a &&
                                        typeof a.type === "string" &&
                                        (
                                            (
                                                "adjustment" in a &&
                                                typeof a.adjustment === "number"
                                            )
                                            ||
                                            (
                                                "modifier" in a &&
                                                typeof a.modifier === "number"
                                            )
                                        )
                                )
                                ? parsed
                                : null;
                        } catch {
                            return null;
                        }
                    })();

                    if (iwrApplications) {
                        $(iwrInfo).tooltipster({
                            theme: "crb-hover",
                            maxWidth: 400,
                            content: await foundry.applications.handlebars.renderTemplate("systems/pe/static/templates/chat/iwr-breakdown.hbs", {
                                applications: iwrApplications,
                            }),
                            contentAsHTML: true,
                        });
                    }
                }
            }

            // Activate listeners for this message
            message.activateListeners($html);
        });
    }
}; 