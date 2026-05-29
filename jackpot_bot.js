require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const EMOJIS = ['🍎', '💎', '7️⃣', '🍀', '🍒', '🌟', '🍇'];

client.once('ready', () => {
    console.log(`🎲 잭팟 봇 로그인 성공: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const userId = message.author.id;

    if (message.content === "!슬롯" || message.content === "!도박") {
        const SLOT_COST = 10;

        try {
            await message.channel.sendTyping();

            const { data: user, error: selectError } = await supabase
                .from('attendance')
                .select('*')
                .eq('user_id', userId)
                .maybeSingle();

            if (selectError) throw selectError;

            let currentTokens = user ? (user.tokens ?? 200) : 200;
            const currentCards = user ? (user.protection_cards ?? 0) : 0;
            const currentStreak = user ? (user.streak ?? 0) : 0;
            const lastCheckin = user ? user.last_checkin : null;

            if (currentTokens < SLOT_COST) {
                return message.reply(`❌ 토큰이 부족합니다! 슬롯을 돌리려면 최소 💰 \`${SLOT_COST} 토큰\`이 필요해요.\n(현재 보유: \`${currentTokens} 토큰\`)`);
            }

            currentTokens -= SLOT_COST;

            const slot1 = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
            const slot2 = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
            const slot3 = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];

            let resultMessage = "";
            let prize = 0;

            if (slot1 === slot2 && slot2 === slot3) {
                if (slot1 === '7️⃣') {
                    prize = 500;
                    resultMessage = `🎰 **[ 신화적 JACKPOT !!! ]** 7️⃣ 7️⃣ 7️⃣\n와 돌았다!!! 500토큰 대박이 터졌습니다! 축하합니다! 🎉🔥`;
                } else if (slot1 === '💎') {
                    prize = 250;
                    resultMessage = `🎰 **[ 전설적 대박 ]** 💎 💎 💎\n운명적인 다이아몬드 트리플! 축하합니다! 💎✨`;
                } else if (slot1 === '🌟') {
                    prize = 150;
                    resultMessage = `🎰 **[ 에픽 트리플 ]** 🌟 🌟 🌟\n별들이 일렬로 반짝입니다! 대단해요! ⭐`;
                } else {
                    prize = 100;
                    resultMessage = `🎰 **[ 일반 트리플 ]** ${slot1} ${slot2} ${slot3}\n이모지 3개가 일치했습니다! 개이득! 🎊`;
                }
            } else if (slot1 === slot2 || slot2 === slot3 || slot1 === slot3) {
                prize = 15; 
                resultMessage = `🎰 **[ 더블 ]** ${slot1} ${slot2} ${slot3}\n2개가 일치해서 소소하게 이득을 보셨습니다. 👍`;
            } else {
                prize = 0;
                resultMessage = `🎰 **[ 꽝 ]** ${slot1} ${slot2} ${slot3}\n아쉽게도 아무것도 맞지 않았습니다... 다음 기회에! 😢`;
            }

            currentTokens += prize;

            await supabase.from('attendance').upsert({
                user_id: userId,
                username: message.author.username,
                tokens: currentTokens,
                protection_cards: currentCards,
                streak: currentStreak,
                last_checkin: lastCheckin
            }, { onConflict: 'user_id' });

            const earnText = prize > 0 ? `💰 \`+${prize} 토큰\` 획득!` : `💸 \`-${SLOT_COST} 토큰\` 증발...`;
            return message.reply(`${resultMessage}\n\n📊 **결과 요약**\n└ ${earnText}\n└ 현재 잔액: 💰 \`${currentTokens} 토큰\``);

        } catch (err) {
            console.error(err);
            return message.reply("⚠️ 슬롯머신 시스템 오류 발생!");
        }
    }
});

client.login(process.env.DISCORD_TOKEN);