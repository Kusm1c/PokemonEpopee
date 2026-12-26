import { PTUSettingsMenu } from "./base.js";

const AutomationSettingsConfig = {
    "levelUpScreen": {
        name: "PTU.Settings.Automation.LevelUpScreen.Name",
        hint: "PTU.Settings.Automation.LevelUpScreen.Hint",
        type: Boolean,
        default: true
    },
    "removeExpiredEffects": {
        name: "PTU.Settings.Automation.RemoveExpiredEffects.Name",
        hint: "PTU.Settings.Automation.RemoveExpiredEffects.Hint",
        type: Boolean,
        default: false
    },
    "autoExpireEffects": {
        name: "PTU.Settings.Automation.AutoExpireEffects.Name",
        hint: "PTU.Settings.Automation.AutoExpireEffects.Hint",
        type: Boolean,
        default: true
    },
    "failAttackIfOutOfRange": {
        name: "PTU.Settings.Automation.FailAttackIfOutOfRange.Name",
        hint: "PTU.Settings.Automation.FailAttackIfOutOfRange.Hint",
        type: Boolean,
        default: true
    },
    "failAttackIfNoTarget": {
        name: "PTU.Settings.Automation.FailAttackIfNoTarget.Name",
        hint: "PTU.Settings.Automation.FailAttackIfNoTarget.Hint",
        type: Boolean,
        default: false
    },
    "flankingDetection": {
        name: "PTU.Settings.Automation.FlankingDetection.Name",
        hint: "PTU.Settings.Automation.FlankingDetection.Hint",
        type: Boolean,
        default: true
    },
    // Epopee: the MoveEffect rules (statuses, MdS, HP...). Off: everything by hand.
    "moveEffects": {
        name: "PTU.Settings.Automation.MoveEffects.Name",
        hint: "PTU.Settings.Automation.MoveEffects.Hint",
        type: Boolean,
        default: true
    },
    "autoFaint": {
        name: "PTU.Settings.Automation.AutoFaint.Name",
        hint: "PTU.Settings.Automation.AutoFaint.Hint",
        type: Boolean,
        default: true
    },
    "autoFaintRecovery": {
        name: "PTU.Settings.Automation.AutoFaintRecovery.Name",
        hint: "PTU.Settings.Automation.AutoFaintRecovery.Hint",
        type: Boolean,
        default: true
    },
    "maxEvasion":{
        name: "PTU.Settings.Automation.MaxEvasion.Name",
        hint: "PTU.Settings.Automation.MaxEvasion.Hint",
        scope: "world",
        config: true,
        default: 9,
        type: Number,
    },
    // Epopee drops Injuries and Massive Damage, so the thresholds that drove them -
    // massiveDamageThresholdPercent and hpInjuryGateIntervalPercent - are gone. Nothing
    // reads them any more, and leaving them in the menu would offer the GM dials that
    // change nothing.
}

export class AutomationSettings extends PTUSettingsMenu {
    static namespace = "automation";

    static get settings() {
        return AutomationSettingsConfig;
    }

    static get SETTINGS() {
        return Object.keys(AutomationSettingsConfig);
    }
}