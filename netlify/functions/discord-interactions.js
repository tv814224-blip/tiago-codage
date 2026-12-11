
import { verifyKey } from "discord-interactions";
import { getStore } from "@netlify/blobs";
import { env } from "./_shared.js";

const response = (type, data = {}) => ({ type, data });

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

async function discord(path, method = "GET", body) {
  const r = await fetch(`https://discord.com/api/v10${path}`, {
    method,
    headers: {
      Authorization: `Bot ${env("DISCORD_BOT_TOKEN")}`,
      "Content-Type": "application/json"
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

  const t = await r.text();
  if (!r.ok) throw new Error(`Discord ${r.status}: ${t}`);
  return t ? JSON.parse(t) : null;
}

export default async request => {
  const raw = await request.text();
  const signature = request.headers.get("x-signature-ed25519");
  const timestamp = request.headers.get("x-signature-timestamp");

  if (
    !signature ||
    !timestamp ||
    !(await verifyKey(
      raw,
      signature,
      timestamp,
      env("DISCORD_PUBLIC_KEY")
    ))
  ) {
    return new Response("Invalid request signature", { status: 401 });
  }

  let interaction;

  try {
    interaction = JSON.parse(raw);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  if (interaction.type === 1) {
    return jsonResponse({ type: 1 });
  }

  const data = interaction.data || {};
  const custom = String(data.custom_id || "");

  try {
    const store = getStore("tiago-codage-requests");

    if (custom.startsWith("tc:")) {
      const permissions = BigInt(interaction.member?.permissions || "0");

      if ((permissions & 8n) === 0n) {
        return jsonResponse(response(4, {
          content: "Seuls les administrateurs du serveur peuvent traiter les demandes.",
          flags: 64
        }));
      }

      const [, action, id] = custom.split(":");
      const req = await store.get(id, { type: "json" });

      if (!req) {
        return jsonResponse(response(4, {
          content: "Cette demande est introuvable.",
          flags: 64
        }));
      }

      if (action === "accept") {
        return jsonResponse(response(4, {
          content: `Sélectionnez le membre Discord qui aura accès au salon du projet **TC-${id.toUpperCase()}**.`,
          flags: 64,
          components: [{
            type: 1,
            components: [{
              type: 5,
              custom_id: `tc:user:${id}`,
              placeholder: "Sélectionner le demandeur",
              min_values: 1,
              max_values: 1
            }]
          }]
        }));
      }

      if (action === "refuse") {
        const ch = await discord("/users/@me/channels", "POST", {
          recipient_id: req.user.id
        });

        await discord(`/channels/${ch.id}/messages`, "POST", {
          content: `Bonjour ${req.firstName},\n\nAprès étude, ta demande **${req.title}** auprès de Tiago Codage n'a pas été acceptée.\n\nMerci pour ton intérêt.`
        });

        req.status = "Refusée";
        await store.setJSON(id, req);

        return jsonResponse(response(4, {
          content: "Demande refusée. Le membre a été informé par message privé.",
          flags: 64
        }));
      }

      if (action === "delete") {
        if (req.channelId) {
          await discord(`/channels/${req.channelId}`, "DELETE");
          req.channelId = null;
          await store.setJSON(id, req);
        }

        return jsonResponse(response(4, {
          content: "Le salon associé a été supprimé. Le message de demande est conservé.",
          flags: 64
        }));
      }
    }

    if (custom.startsWith("tc:user:")) {
      const permissions = BigInt(interaction.member?.permissions || "0");

      if ((permissions & 8n) === 0n) {
        return jsonResponse(response(4, {
          content: "Action réservée aux administrateurs.",
          flags: 64
        }));
      }

      const id = custom.split(":")[2];
      const req = await store.get(id, { type: "json" });

      if (!req) {
        return jsonResponse(response(4, {
          content: "Demande introuvable.",
          flags: 64
        }));
      }

      const selected = data.values?.[0];

      if (!selected) {
        return jsonResponse(response(4, {
          content: "Aucun membre sélectionné.",
          flags: 64
        }));
      }

      const guildId = env("DISCORD_GUILD_ID");
      const categoryId = env("DISCORD_CATEGORY_ID");
      const roleId = env("DISCORD_ALLOWED_ROLE_ID");

      const channel = await discord(`/guilds/${guildId}/channels`, "POST", {
        name: `projet-${String(req.user.username || "membre").toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 70)}-${id}`,
        type: 0,
        parent_id: categoryId,
        permission_overwrites: [
          { id: guildId, type: 0, deny: "1024" },
          { id: roleId, type: 0, allow: "68608" },
          { id: selected, type: 1, allow: "68608" },
          { id: env("DISCORD_APPLICATION_ID"), type: 1, allow: "68608" }
        ]
      });

      req.channelId = channel.id;
      req.status = "Acceptée";
      req.selectedUserId = selected;
      await store.setJSON(id, req);

      const embed = {
        title: "⌁ ESPACE PROJET — TIAGO CODAGE",
        color: 0x9cff65,
        description: "Votre demande a été acceptée. Vous pouvez échanger ici avec l'équipe.",
        fields: [
          { name: "PROJET", value: req.title },
          { name: "DESCRIPTION", value: req.description.slice(0, 1024) },
          { name: "PRÉNOM", value: req.firstName },
          { name: "DEMANDEUR", value: `<@${req.user.id}>` },
          { name: "RÉFÉRENCE", value: `TC-${id.toUpperCase()}` }
        ],
        footer: { text: "TIAGO CODAGE • ESPACE PRIVÉ" }
      };

      await discord(`/channels/${channel.id}/messages`, "POST", {
        content: `<@${selected}> <@&${roleId}>`,
        embeds: [embed]
      });

      return jsonResponse(response(4, {
        content: `Salon privé créé : <#${channel.id}>`,
        flags: 64
      }));
    }

    return jsonResponse(response(4, {
      content: "Action inconnue.",
      flags: 64
    }));

  } catch (e) {
    console.error("discord-interactions:", e);

    return jsonResponse(response(4, {
      content: "Une erreur est survenue. Vérifiez les permissions du bot.",
      flags: 64
    }));
  }
};
