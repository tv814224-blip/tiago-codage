
import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import { json, getSession, env } from "./_shared.js";

export default async request => {
  if (request.method !== "POST") {
    return json(405, { error: "Méthode non autorisée." });
  }

  const session = getSession(request);

  if (!session) {
    return json(401, { error: "Connectez-vous avec Discord." });
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Formulaire invalide." });
  }

  const title = String(body.title || "").trim();
  const description = String(body.description || "").trim();
  const firstName = String(body.firstName || "").trim();

  if (!title || !description || !firstName) {
    return json(400, { error: "Tous les champs sont obligatoires." });
  }

  if (title.length > 100 || description.length > 3000 || firstName.length > 60) {
    return json(400, { error: "Un champ dépasse la longueur autorisée." });
  }

  const id = crypto.randomUUID().slice(0, 8);

  const req = {
    id,
    title,
    description,
    firstName,
    user: session.user,
    createdAt: new Date().toISOString(),
    status: "En attente",
    channelId: null
  };

  try {
    const store = getStore("tiago-codage-requests");
    await store.setJSON(id, req);

    const embed = {
      title: "⌁ NOUVELLE DEMANDE — TIAGO CODAGE",
      description: "Une nouvelle demande de création de site vient d'être reçue.",
      color: 0x9cff65,
      fields: [
        { name: "▸ TITRE DU PROJET", value: title.slice(0, 1024) },
        { name: "▸ DESCRIPTION", value: description.slice(0, 1024) },
        { name: "▸ PRÉNOM", value: firstName },
        { name: "▸ DEMANDEUR DISCORD", value: `<@${session.user.id}> · ${session.user.username}` },
        { name: "▸ RÉFÉRENCE", value: `TC-${id.toUpperCase()}` }
      ],
      footer: { text: "TIAGO CODAGE • CENTRE DE DEMANDES" },
      timestamp: req.createdAt
    };

    const msg = await fetch(
      `https://discord.com/api/v10/channels/${env("DISCORD_REQUEST_CHANNEL_ID")}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bot ${env("DISCORD_BOT_TOKEN")}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          embeds: [embed],
          components: [{
            type: 1,
            components: [
              { type: 2, style: 3, label: "ACCEPTER", emoji: { name: "✅" }, custom_id: `tc:accept:${id}` },
              { type: 2, style: 4, label: "REFUSER", emoji: { name: "❌" }, custom_id: `tc:refuse:${id}` },
              { type: 2, style: 2, label: "SUPPRIMER", emoji: { name: "🗑️" }, custom_id: `tc:delete:${id}` }
            ]
          }]
        })
      }
    );

    if (!msg.ok) {
      throw new Error(`Discord API ${msg.status}: ${await msg.text()}`);
    }

    const message = await msg.json();
    req.messageId = message.id;
    await store.setJSON(id, req);

    return json(200, { ok: true, id });
  } catch (error) {
    console.error("submit-request:", error);
    return json(502, {
      error: "Impossible d'envoyer la demande sur Discord. Vérifiez la configuration du bot."
    });
  }
};
