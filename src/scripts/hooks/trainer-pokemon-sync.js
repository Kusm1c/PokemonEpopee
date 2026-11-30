export const TrainerPokemonSync = {
  listen() {
      // On game ready, ensure all Pokemon have correct level caps - and their party rules,
      // which need the Trainers and the folders, not built yet at their first preparation.
      Hooks.on("ready", () => {          
          const pokemonWithTrainers = game.actors.filter(actor => 
              actor.type === "pokemon" && 
              (actor.flags?.pe?.party?.trainer || actor.partyTrainer)
          );
          
          pokemonWithTrainers.forEach(pokemon => {
              try {
                  pokemon.prepareData();
              } catch (error) {
                  console.error(`PTU | Error initializing level caps for ${pokemon.name}:`, error);
              }
          });
      });

      Hooks.on("updateActor", (actor, updateData, options, userId) => {
          if (actor.type !== "character") return;
          
          const levelUpdated = foundry.utils.hasProperty(updateData, "system.level") ||
                              foundry.utils.hasProperty(updateData, "system.level.current") ||
                              foundry.utils.hasProperty(updateData, "system.level.milestones") ||
                              foundry.utils.hasProperty(updateData, "system.level.miscexp");
          
          if (!levelUpdated) return;
                    
          const trainerPokemon = game.actors.filter(pokemon => 
              pokemon.type === "pokemon" && 
              pokemon.flags?.pe?.party?.trainer === actor.id
          );
          
          trainerPokemon.forEach(pokemon => {
              try {
                  pokemon.refreshPreparedData();
              } catch (error) {
                  console.error(`PTU | Error updating Pokemon ${pokemon.name}:`, error);
              }
          });
          
          Object.values(ui.windows).forEach(window => {
              if (window.constructor.name === "PTUPokemonTrainingSheet" && window.trainer?.id === actor.id) {
                  window.render(false);
              }
          });
      });
      
      // Epopee: party rules ("scope": "party"). A Pokémon prepares them again when the
      // Trainer they come from could have changed - its folder, its owner, its flags, the
      // folders around it, the character of its owner - or when the Trainer's items change.
      const hasPartyRules = (item) => (item?._source?.system?.rules ?? item?.system?.rules ?? [])
          .some((r) => ["party", "self-and-party"].includes(r?.scope));
      const refreshPokemon = (pokemon) => {
          try {
              pokemon.refreshPreparedData();
              // Unlinked tokens carry their own copy of the actor.
              for (const token of pokemon.getActiveTokens?.(false, true) ?? []) {
                  if (token.actorLink || !token.actor || token.actor === pokemon) continue;
                  token.actor.refreshPreparedData?.();
              }
          } catch (error) {
              console.error(`PTU | Error refreshing the party rules of ${pokemon.name}:`, error);
          }
      };
      const allPokemon = () => game.actors.filter((a) => a.type === "pokemon");
      const refreshParty = (trainer) => {
          for (const pokemon of allPokemon()) {
              if (pokemon.partyTrainer?.id === trainer.id || pokemon.flags?.pe?.party?.trainer === trainer.id) refreshPokemon(pokemon);
          }
      };
      for (const hook of ["createItem", "deleteItem", "updateItem"]) {
          Hooks.on(hook, (item, changes) => {
              const trainer = item.parent;
              if (trainer?.documentName !== "Actor" || trainer.type !== "character") return;
              const touchedRules = hook === "updateItem" && (foundry.utils.hasProperty(changes ?? {}, "system.rules") || foundry.utils.hasProperty(changes ?? {}, "flags.pe"));
              if (!hasPartyRules(item) && !touchedRules) return;
              refreshParty(trainer);
          });
      }

      // The Pokémon moved to another folder, changed owner or party flags.
      Hooks.on("updateActor", (actor, changes) => {
          const moved = "folder" in (changes ?? {}) || "ownership" in (changes ?? {});
          if (actor.type === "pokemon") {
              if (moved || foundry.utils.hasProperty(changes ?? {}, "flags.pe.party")) refreshPokemon(actor);
              return;
          }
          // A Trainer moved to another folder: the "Party" folders around may now be theirs.
          if (actor.type === "character" && moved) allPokemon().forEach(refreshPokemon);
      });

      // A "Party" / "Box" folder renamed or moved.
      Hooks.on("updateFolder", (folder, changes) => {
          if (folder.type !== "Actor") return;
          if (!("name" in (changes ?? {})) && !("folder" in (changes ?? {}))) return;
          const inside = (actor) => {
              for (let f = actor.folder; f; f = f.folder) if (f.id === folder.id) return true;
              return false;
          };
          allPokemon().filter(inside).forEach(refreshPokemon);
      });

      // A player's character changed: the Pokémon they own may follow another Trainer.
      Hooks.on("updateUser", (user, changes) => {
          if (!("character" in (changes ?? {}))) return;
          allPokemon().filter((p) => p.testUserPermission?.(user, "OWNER") && !user.isGM).forEach(refreshPokemon);
      });

  }
};
