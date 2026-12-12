import express from "express";
import { useLogger } from "../../../../../utils/logs/logtail.js";
import { APIResponse as reply } from "../utils/responseClass.js";
import { SubscriptionSKUs } from "@sessionsbot/shared";
import verifyToken from "../../../../middleware/verifyToken.js";
import { verifyGuildMember } from "../../../../middleware/guildMembership.js";
import core from "../../../../../utils/core/core.js";
import { ChannelType } from "discord.js";
import sessionTemplatesRouter from "./sessions/sessionTemplates.js";
import { requiredBotPermsStrings } from "../../../../../utils/bot/permissions/required.js";
import { getGuildEntitlementsFromId } from "../../../../../utils/bot/entitlements.js";
import guildPreferencesRouter from "./preferences.js";
import sessionRouter from "./sessions/sessions.js";
import migratingRouter from "./migrating.js";
import { HttpStatusCode } from "axios";

const guildsRouter = express.Router({ mergeParams: true });
const createLog = useLogger();

// GET/FETCH - Guild Channels:
// URL: https://api.sessionsbot.fyi/guilds/:guildId/channels
guildsRouter.get('/:guildId/channels', verifyToken, verifyGuildMember(true), async (req, res) => {
    try {
        // Parse req:
        const guildId = req.params['guildId']?.toString()
        if (!guildId) return new reply(res).failure(`Bad Request - Missing "guildId" parameter!`, HttpStatusCode.BadRequest)
        // Fetch guild channels:
        const guildFetch = await core.botClient.guilds.fetch(String(guildId));
        const channelFetch = await guildFetch.channels.fetch();
        const filteredChannels = channelFetch.filter(ch => ch && (ch?.type == ChannelType.GuildText || ch?.type == ChannelType.GuildCategory))
        // Return result data:
        let result = {
            sendable: filteredChannels.filter(ch => {
                const perms = ch.permissionsFor(guildFetch.members.me)
                return (ch.isSendable() && perms?.has(requiredBotPermsStrings, true))
            }),
            all: filteredChannels
        }
        return new reply(res).success(result)

    } catch (err) {
        // Log & Return Error:
        const guildId = String(req?.params?.guildId)
        createLog.for('Api').error(`Failed to fetch guild channels! - Guild: ${guildId}`, { err, userId: req?.auth?.profile?.discord_id, guildId });
        return new reply(res).failure(err, 500)
    }
});


// GET/FETCH - Guild Roles:
// URL: https://api.sessionsbot.fyi/guilds/:guildId/roles
guildsRouter.get('/:guildId/roles', verifyToken, verifyGuildMember(true), async (req, res) => {
    try {
        // Parse req:
        const guildId = req.params['guildId']?.toString()
        if (!guildId) return new reply(res).failure(`Bad Request - Missing "guildId" parameter!`, HttpStatusCode.BadRequest)
        // Fetch guild roles:
        const guildFetch = await core.botClient.guilds.fetch(String(guildId));
        const guildRoles = await guildFetch.roles.fetch();
        // Return result data:
        return new reply(res).success(guildRoles)
    } catch (err) {
        // Log & Return Error:
        const guildId = String(req?.params?.guildId)
        createLog.for('Api').error(`Failed to fetch guild roles! - Guild: ${guildId}`, { err, userId: req?.auth?.profile?.discord_id, guildId });
        return new reply(res).failure(err, 500)
    }
});


// GET/FETCH - Guild Custom Emojis:
// URL: https://api.sessionsbot.fyi/guilds/:guildId/emojis
guildsRouter.get('/:guildId/emojis', verifyToken, verifyGuildMember(true), async (req, res) => {
    try {
        // Parse req:
        const guildId = req.params['guildId']?.toString()
        if (!guildId) return new reply(res).failure(`Bad Request - Missing "guildId" parameter!`, HttpStatusCode.BadRequest)
        // Fetch guild roles:
        const guildFetch = await core.botClient.guilds.fetch(guildId);
        const guildEmojis = await guildFetch.emojis.fetch();
        const filtered = guildEmojis.filter(e => e?.available)
            .map(e => ({
                name: e.name,
                animated: e.animated,
                id: e.id,
                url: e.imageURL({ size: 256 }),
                value: `<${e?.animated ? 'a' : ''}:${e?.name}:${e?.id}>`
            }))
        // Return result data:
        return new reply(res).success(filtered)
    } catch (err) {
        // Log & Return Error:
        const guildId = String(req?.params?.guildId)
        createLog.for('Api').error(`Failed to fetch guild emojis! - Guild: ${guildId}`, { err, userId: req?.auth?.profile?.discord_id, guildId });
        return new reply(res).failure(err, 500)
    }
});


// GET/FETCH - Guild Subscription:
// URL: https://api.sessionsbot.fyi/guilds/:guildId/subscription
guildsRouter.get('/:guildId/subscription', verifyToken, verifyGuildMember(true), async (req, res) => {
    try {
        // Parse req:
        const guildId = req.params['guildId']?.toString()
        if (!guildId) return new reply(res).failure(`Bad Request - Missing "guildId" parameter!`, HttpStatusCode.BadRequest)

        // Fetch Guild Entitlements from Id:
        const entitlements = await getGuildEntitlementsFromId(String(guildId))
        if (!entitlements.success) { throw entitlements };

        // Determine Plan from Entitlements:
        const subscriptionLevel = () => {
            const ownedSKUs = entitlements.entitlements?.map(e => e.sku_id)
            if (ownedSKUs?.includes(SubscriptionSKUs.ENTERPRISE)) return 'ENTERPRISE';
            else if (ownedSKUs?.includes(SubscriptionSKUs.PREMIUM)) return 'PREMIUM';
            else return 'FREE';
        }

        // Return result data:
        return new reply(res).success({ plan: subscriptionLevel(), entitlements: entitlements?.entitlements })
    } catch (err) {
        // Log & Return Error:
        const guildId = String(req?.params?.guildId)
        createLog.for('Api').error(`Failed to fetch guild subscription!`, { err, userId: req?.auth?.profile?.discord_id, guildId });
        return new reply(res).failure(err, 500)
    }
})


// Session Template - Endpoints:
guildsRouter.use(`/:guildId/sessions`, sessionRouter);
guildsRouter.use(`/:guildId/sessions/templates`, sessionTemplatesRouter);
guildsRouter.use('/:guildId/preferences', guildPreferencesRouter)

// Migrating Templates - Endpoints:
guildsRouter.use(`/:guildId/migrating`, migratingRouter)


// Export Router:
export default guildsRouter;