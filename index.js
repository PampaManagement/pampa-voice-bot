require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  REST,
  Routes
} = require('discord.js');

const axios = require('axios');
const fs = require('fs');

function enhanceText(input) {
  // Basic emotional enhancer for Eleven v3
  const flirtyPrefixes = [
    "[whispering] [flirty]",
    "[softly] [playful]",
    "[happy] [teasing]",
    "[gentle laugh]"
  ];

  const endings = [
    "[chuckles]",
    "[soft laugh]",
    "[giggles]",
    ""
  ];

  const prefix =
    flirtyPrefixes[Math.floor(Math.random() * flirtyPrefixes.length)];

  const ending =
    endings[Math.floor(Math.random() * endings.length)];

  return `${prefix} ${input} ${ending}`;
}

function enhanceReels(input) {
  // Clean enhancer for IG reels — no flirty tags, no giggles
  const prefixes = [
    "[clearly]",
    "[confident]",
    "[upbeat]",
    ""
  ];

  const prefix =
    prefixes[Math.floor(Math.random() * prefixes.length)];

  return `${prefix} ${input}`;
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const commands = [
  new SlashCommandBuilder()
    .setName('speak2')
    .setDescription('Generate a voice message')
    .addStringOption(option =>
      option
        .setName('voice')
        .setDescription('Choose the voice')
        .setRequired(true)
        .addChoices(
          { name: 'Felicity', value: 'felicity' },
          { name: 'Clovis', value: 'clovis' },
          { name: 'Sarah', value: 'sarah' },
          { name: 'Dallas', value: 'dallas' },
          { name: 'Kalia', value: 'kalia' },
          { name: 'Emily', value: 'emily' },
          { name: 'Hanna', value: 'hanna' },
          { name: 'Olivia', value: 'olivia' },
          { name: 'IG reels', value: 'mark' }
        )
    )
    .addStringOption(option =>
      option
        .setName('text')
        .setDescription('What the bot should say')
        .setRequired(true)
    )
].map(command => command.toJSON());

client.once('ready', async () => {
  console.log(`Logged in as ${client.user.tag}`);

  const rest = new REST({ version: '10' }).setToken(
    process.env.DISCORD_TOKEN
  );

  try {
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands }
    );

    console.log('Slash command /speak2 registered');
  } catch (error) {
    console.error(error);
  }
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'speak2') return;

  await interaction.deferReply();

  const voiceOption = interaction.options.getString('voice');
  const rawText = interaction.options.getString('text');

  let text;

  if (voiceOption === 'clovis') {
    text = rawText;
  } else if (voiceOption === 'mark') {
    text = enhanceReels(rawText);
  } else {
    text = enhanceText(rawText);
  }

  let selectedVoiceId;

  if (voiceOption === 'clovis') {
    selectedVoiceId = process.env.CLOVIS_VOICE_ID;
  } else if (voiceOption === 'sarah') {
    selectedVoiceId = process.env.SARAH_VOICE_ID;
  } else if (voiceOption === 'dallas') {
    selectedVoiceId = process.env.DALLAS_VOICE_ID;
  } else if (voiceOption === 'kalia') {
    selectedVoiceId = process.env.KALIA_VOICE_ID;
  } else if (voiceOption === 'emily') {
    selectedVoiceId = process.env.EMILY_VOICE_ID;
  } else if (voiceOption === 'mark') {
    selectedVoiceId = process.env.MARK_VOICE_ID;
  } else if (voiceOption === 'hanna') {
    selectedVoiceId = process.env.HANNA_VOICE_ID;
  } else if (voiceOption === 'olivia') {
    selectedVoiceId = process.env.OLIVIA_VOICE_ID;
  } else {
    selectedVoiceId = process.env.FELICITY_VOICE_ID;
  }

  try {
    const response = await axios({
      method: 'POST',

      url: `https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}`,

      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json'
      },

      data: {
        text,
        model_id:
          voiceOption === 'clovis'
            ? 'eleven_multilingual_v2'
            : 'eleven_v3',

        voice_settings: {
          stability: 0.4,
          similarity_boost: 0.85,
          style: 0.6,
          use_speaker_boost: true
        }
      },

      responseType: 'arraybuffer'
    });

    fs.writeFileSync('output.mp3', response.data);

    await interaction.editReply({
      content: "Here's your audio:",
      files: ['output.mp3']
    });

  } catch (error) {

    // Shows the ACTUAL ElevenLabs error in Railway
    console.error(
      error.response?.data?.toString() || error.message
    );

    await interaction.editReply('Error generating voice.');
  }
});

client.login(process.env.DISCORD_TOKEN);
