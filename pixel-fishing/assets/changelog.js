// "What's new": version history of every game in this repo, plus thanks to the players
// whose feedback shaped them. Same file in every app folder; keep the copies identical.
// Add a new entry at the TOP of a game's list when you ship; its `v` becomes the version
// shown on the header button.
(function () {
  // type: 'new' = new feature, 'up' = improvement, 'fix' = bug fix
  const GAMES = [
    {
      id: 'co-ca-ngua',
      name: 'Cờ Cá Ngựa',
      log: [
        {
          v: '1.3',
          d: '2026-12-26',
          items: [
            ['up', 'Messages name the player with their picture and name instead of a colour. Long names always fit.', 'Thông báo dùng ảnh và tên người chơi thay cho tên màu. Tên dài vẫn gọn trong khung.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-26',
          items: [
            ['fix', 'Lighter on slow computers and phones.', 'Chạy nhẹ hơn trên máy yếu và điện thoại.'],
            ['up', 'If you can kick a horse, you have to.', 'Đá được ngựa thì bắt buộc phải đá.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-26',
          items: [
            ['new', 'With a double you choose: 2-2 can go 2 or 4.', 'Đổ đôi thì được chọn: 2-2 đi 2 hoặc 4 ô.'],
            ['new', 'Kick in a row: with 2-2, horses 2 or 4 squares apart all go home in one move.', 'Đá liên hoàn: đổ 2-2 thì các ngựa cách nhau 2 hoặc 4 ô bị đá hết trong một nước.'],
            ['up', 'Coming home, a horse counts on through the gate straight up the ranks. After that every double is one rank up.', 'Về đích: ngựa đi thẳng từ ngoài lên bậc theo số bước, sau đó mỗi lần đổ đôi nhích lên một bậc.'],
            ['up', 'Another lucky roll every time, with no limit of three in a row.', 'Đổ đôi hoặc 1-6 lần nào cũng được đổ thêm, không giới hạn 3 lần.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-26',
          items: [
            ['new', 'Cờ Cá Ngựa, the Vietnamese horse race for 2 to 4 players, with bots for the empty seats.', 'Cờ Cá Ngựa luật Việt Nam cho 2 đến 4 người, thiếu người thì có máy chơi cùng.'],
            ['new', 'Every horse that can go lights up, with its target square; a red cross-hair marks a horse you can kick.', 'Ngựa nào đi được sẽ sáng lên kèm ô đích, ngựa đá được có hồng tâm đỏ.'],
            ['new', 'Leave or go idle and a bot plays for you until you are back.', 'Rời phòng hoặc để máy lâu thì bot chơi thay cho đến khi bạn quay lại.'],
            ['new', 'Zoom with the mouse wheel or two fingers and drag the board around.', 'Lăn chuột hoặc chụm hai ngón để phóng to, kéo để di chuyển bàn cờ.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-farm',
      name: 'Pixel Farm',
      log: [
        {
          v: '1.7',
          d: '2026-12-26',
          items: [
            ['up', 'Twice as smooth: 60 frames a second, and it adjusts by itself on slower machines.', 'Mượt gấp đôi: 60 khung hình/giây, máy yếu thì tự điều chỉnh.'],
            ['fix', 'Coming back after leaving the tab no longer leaves the game slow and blurry.', 'Rời tab rồi quay lại, game không còn bị chậm và mờ.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-26',
          items: [
            ['new', 'Players now show their picture: above their head, on the neighbour cards and in the farm log.', 'Hiện ảnh đại diện của người chơi: trên đầu nhân vật, thẻ hàng xóm và nhật ký nông trại.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-26',
          items: [
            ['new', 'Studio: invite people to watch along, one by one or the whole room 👋', 'Studio: mời từng người hoặc cả phòng xem cùng 👋'],
            ['new', 'The 📺 button shows how many are listening. Invitations are a small bubble that closes by itself.', 'Nút 📺 hiện số người đang nghe. Lời mời giờ là bong bóng nhỏ, tự đóng sau vài giây.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-26',
          items: [
            ['new', 'Decorate your farm 🎨: 69 things to put up, from fences and paths to lamps, a windmill and a balloon. Fences join by themselves, swipe to build a whole row.', 'Trang trí nông trại 🎨: 69 món, từ hàng rào, lối đi tới đèn, cối xay gió, khinh khí cầu. Hàng rào tự nối nhau, vuốt một cái là ra cả dãy.'],
            ['new', '13 houses: cottages, a stilt house, two and three storeys, villas and a castle, with a roof colour of your choice.', '13 kiểu nhà: nhà gỗ, nhà sàn, nhà ngói, nhà 1 lầu, 2 lầu, biệt thự và lâu đài, tự chọn màu mái.'],
            ['new', 'Lamps and windows glow at night. Tired farmers sleep in the hammock, and the well grants a wish a day.', 'Đèn và cửa sổ sáng lên khi đêm xuống. Nông dân mệt thì ra võng nằm, giếng ước tặng quà mỗi ngày.'],
            ['new', 'Leave a heart on a farm you like, and three new medals.', 'Thả tim cho nông trại bạn thích, và thêm ba huy chương mới.'],
            ['new', 'Farmers walk around things instead of through them.', 'Nông dân biết đi vòng qua đồ vật thay vì đi xuyên qua.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-26',
          items: [
            ['new', 'A gift every day 🎁. Miss a day and you simply go on from where you were.', 'Điểm danh nhận quà mỗi ngày 🎁. Lỡ nghỉ một ngày cũng không mất chuỗi.'],
            ['new', 'Jobs for the week next to the daily ones, and three new kinds of jobs.', 'Thêm nhiệm vụ tuần bên cạnh nhiệm vụ ngày, và ba loại nhiệm vụ mới.'],
            ['new', '48 medals to collect. Neighbours see how many you have.', '48 huy chương để sưu tầm. Hàng xóm nhìn thấy bạn có bao nhiêu.'],
            ['new', 'Choosing a neighbour is easier: big house cards show who needs water and who has ripe plants. Go straight from one farm to the next.', 'Chọn nhà hàng xóm dễ nhìn hơn: thẻ nhà lớn, thấy ngay ai cần tưới, ai có cây chín. Đi thẳng từ nhà này sang nhà khác.'],
            ['new', 'Every farmer has a roof colour of their own.', 'Mỗi người có một màu mái nhà riêng.'],
            ['fix', 'With sprinklers or the feeder you no longer get jobs that cannot be done.', 'Có máy tưới hoặc máng ăn tự động thì không còn bị giao nhiệm vụ không làm được.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-26',
          items: [
            ['new', 'Weather: rain and snow water your field, golden sun and breeze speed things up, a rainbow makes harvests bigger. Tap the clock for the forecast.', 'Thời tiết: mưa và tuyết tưới cây giúp bạn, nắng vàng và gió mát làm mọi thứ nhanh hơn, cầu vồng cho thu hoạch nhiều hơn. Chạm đồng hồ để xem dự báo.'],
            ['new', 'A travelling merchant visits and pays double for three things.', 'Thương nhân ghé chơi, mua ba món giá gấp đôi.'],
            ['new', 'Nights of falling stars: tap them for coins.', 'Đêm sao rơi: chạm sao để nhặt xu.'],
            ['new', 'Mini game: catch the 10 runaway chicks, three times a day.', 'Mini game: bắt 10 chú gà con sổng chuồng, mỗi ngày 3 lượt.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-26',
          items: [
            ['new', 'Studio 📺: play YouTube songs together while you farm. Anyone can add the next one.', 'Studio 📺: cả phòng cùng nghe nhạc YouTube trong lúc làm vườn. Ai cũng thêm bài được.'],
            ['new', 'Plants that grow back 🔁: water spinach and tea. Plant and water once, then cut again and again. They sell for little.', 'Cây hái liên tục 🔁: rau muống và trà. Trồng và tưới một lần, hái xong tự mọc lại, bù lại bán rẻ.'],
            ['new', 'Lemon trees from level 1, and a shovel to clear a spot.', 'Cây chanh trồng được từ cấp 1, và xẻng để dọn ô.'],
            ['new', 'Tap an empty spot and pick a seed: it is planted right there.', 'Chạm ô trống rồi chọn hạt là trồng luôn vào ô đó.'],
            ['new', 'Faster days: a farm day is 8 minutes, a season about an hour.', 'Thời gian trôi nhanh hơn: một ngày 8 phút, một mùa gần 1 giờ.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-26',
          items: [
            ['new', 'Your own farm: 13 crops, 3 fruit trees, 12 animals, orders to deliver and a barn to fill.', 'Nông trại của riêng bạn: 13 cây trồng, 3 cây ăn quả, 12 vật nuôi, đơn hàng để giao và nhà kho để lấp đầy.'],
            ['new', 'Visit your neighbours: water their plants, pet their animals, give presents, or sneak a ripe fruit while the dog looks away.', 'Ghé thăm hàng xóm: tưới cây, vuốt ve vật nuôi, tặng quà, hoặc hái trộm một quả chín lúc chó không để ý.'],
            ['new', 'Everything keeps growing while you rest or close the game.', 'Cây và vật nuôi vẫn lớn khi bạn nghỉ tay hoặc tắt game.'],
          ],
        },
      ],
    },
    {
      id: 'draw-guess',
      name: 'Sketch & Guess',
      log: [
        {
          v: '1.12',
          d: '2026-12-23',
          items: [
            ['fix', 'Scrollbars match the game instead of the browser\'s white ones', 'Thanh cuộn hợp màu game, không còn thanh trắng mặc định'],
          ],
        },
        {
          v: '1.11',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.10',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.9',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-21',
          items: [
            ['fix', 'Names on the reveal card no longer blink while players rate the drawing.', 'Tên trên thẻ kết quả không còn nhấp nháy khi mọi người chấm sao bức vẽ.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
            ['new', 'Background music. Turn it down or off in the sound panel.', 'Nhạc nền. Vặn nhỏ hoặc tắt trong bảng âm thanh.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-19',
          items: [
            ['new', 'Rate the drawing: after each turn players give it 1–5 stars, and the artist earns points from the stars. Host can turn it on in the lobby.', 'Chấm điểm tranh: hết mỗi lượt, người chơi chấm 1–5 sao và người vẽ được cộng điểm theo số sao. Chủ phòng bật trong phòng chờ.'],
            ['new', 'Best artist award at the end of the game.', 'Giải “Họa sĩ xuất sắc” khi kết thúc game.'],
            ['new', 'More tools: circle, triangle, star, heart, arrow, marker and color picker.', 'Thêm công cụ: hình tròn, tam giác, ngôi sao, trái tim, mũi tên, bút dạ quang và lấy màu.'],
            ['up', '32 colors plus a custom color, and more brush sizes.', '32 màu cùng ô chọn màu tự do, thêm cỡ bút.'],
            ['up', 'Removed the Clear board button so nobody wipes a drawing by mistake.', 'Bỏ nút Xóa bảng để không ai lỡ tay xóa mất bức vẽ.'],
            ['new', "“What's new” button with this list.", 'Nút xem lịch sử cập nhật (danh sách này).'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-19',
          items: [
            ['new', 'Send feedback to the author from How to play.', 'Gửi góp ý cho tác giả ngay trong mục Cách chơi.'],
            ['new', 'Vietnamese interface, each player picks EN or VI.', 'Giao diện tiếng Việt, mỗi người tự chọn EN hoặc VI.'],
            ['new', 'How to play popup with an author card.', 'Bảng Cách chơi kèm thông tin tác giả.'],
            ['new', 'Vietnamese word language; words repeat much less.', 'Bộ từ tiếng Việt; từ ít bị lặp lại hơn.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-19',
          items: [
            ['new', 'The artist presses Start when ready; the game pauses after each drawing so the artist can explain it.', 'Người vẽ bấm Bắt đầu khi sẵn sàng; game dừng sau mỗi bức để người vẽ kể về tranh.'],
            ['new', 'Gallery of every drawing in the game.', 'Bộ sưu tập các bức vẽ trong game.'],
            ['new', 'Watch mode for people who only want to look.', 'Chế độ Xem cho ai chỉ muốn xem.'],
            ['fix', 'The 15 s word-choice countdown is back.', 'Đồng hồ 15 giây chọn từ hoạt động lại.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-18',
          items: [
            ['new', '8-bit pixel theme (default), switchable per player.', 'Giao diện pixel 8-bit (mặc định), mỗi người tự đổi được.'],
            ['up', 'New look: letter tiles, ring timer, confetti.', 'Giao diện mới: ô chữ, đồng hồ vòng, pháo giấy.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-18',
          items: [
            ['new', 'Bigger word lists, your own words and a custom draw time.', 'Nhiều từ hơn, tự nhập từ và tự đặt thời gian vẽ.'],
            ['new', 'Line, rectangle and ellipse tools; redo.', 'Công cụ đường thẳng, hình chữ nhật, elip; làm lại.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-18',
          items: [['fix', 'Chat and guess box blocked inside Free4Talk.', 'Khung chat và ô đoán bị Free4Talk chặn.']],
        },
        { v: '1.0', d: '2026-12-18', items: [['new', 'First release.', 'Phát hành bản đầu tiên.']] },
      ],
    },
    {
      id: 'odd-one-out',
      name: 'Odd One Out',
      log: [
        {
          v: '1.9',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-22',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers from the next game (👁 on their seat).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem từ ván sau (nút 👁 trên ghế).'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-20',
          items: [['fix', 'The ? button no longer drops to a second line in the header while the clock is showing.', 'Nút ? không còn bị rớt xuống dòng thứ hai trên đầu trang khi đồng hồ đang chạy.']],
        },
        {
          v: '1.5',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
            ['new', 'Background music. Turn it down or off in the sound panel.', 'Nhạc nền. Vặn nhỏ hoặc tắt trong bảng âm thanh.'],
            ['fix', 'The title no longer runs under the buttons on narrow screens.', 'Tiêu đề không còn đè lên các nút trên màn hình hẹp.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-19',
          items: [
            ['new', 'Skip vote: tap Skip if you do not want to vote anyone out. Most skips means nobody leaves.', 'Bỏ phiếu trống (Skip): bấm Skip nếu không muốn loại ai. Skip nhiều nhất thì không ai bị loại.'],
            ['new', 'Host can end the vote early instead of waiting for everyone.', 'Chủ phòng có thể kết thúc vote sớm, không phải chờ đủ người.'],
            ['new', "“What's new” button with this list.", 'Nút xem lịch sử cập nhật (danh sách này).'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-19',
          items: [['new', 'Send feedback to the author from How to play.', 'Gửi góp ý cho tác giả ngay trong mục Cách chơi.']],
        },
        {
          v: '1.2',
          d: '2026-12-19',
          items: [
            ['new', 'Vietnamese interface and 917 Vietnamese word pairs.', 'Giao diện tiếng Việt và 917 cặp từ tiếng Việt.'],
            ['fix', 'Vietnamese text now renders in a readable pixel font.', 'Chữ tiếng Việt hiển thị rõ bằng font pixel phù hợp.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-19',
          items: [
            ['up', 'Voice-first turns, ready buttons and private notes.', 'Lượt nói rõ ràng hơn, nút Sẵn sàng và ghi chú riêng.'],
            ['new', 'Tie-break: tied players speak again, then a re-vote.', 'Hòa phiếu: người bị hòa nói thêm rồi vote lại.'],
            ['fix', 'Clearer pixel numbers.', 'Số pixel dễ đọc hơn.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-19',
          items: [['new', 'First release: 558 word pairs and a Watch mode.', 'Phát hành bản đầu: 558 cặp từ và chế độ Xem.']],
        },
      ],
    },
    {
      id: 'werewolf',
      name: 'Werewolf',
      log: [
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers from the next game (👁 on their seat).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem từ ván sau (nút 👁 trên ghế).'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['fix', 'Your pack\'s names no longer blink while players press Ready.', 'Tên đồng bọn không còn nhấp nháy khi mọi người bấm Sẵn sàng.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-20',
          items: [
            ['new', 'Seven new roles: Wolf Cub, Minion, Apprentice Seer, Elder, Masons, Cursed and Tanner.', 'Thêm 7 vai mới: Sói con, Tay sai, Tiên tri tập sự, Già làng, Hội kín, Kẻ bị nguyền và Kẻ chán đời.'],
            ['new', 'Suggested setups: Starter, Classic, Wolf pack, Chaos or your own roles. Each one shows the roles it gives for the players in the room.', 'Bộ vai gợi ý: Người mới, Cổ điển, Bầy sói, Hỗn loạn hoặc tự chọn vai. Mỗi bộ hiện sẵn các vai sẽ có với số người trong phòng.'],
            ['new', 'Set the counts: the host can set the number of every role, werewolves included. Villagers fill the rest and the balance meter shows who has the edge.', 'Tự chỉnh số lượng: chủ phòng chỉnh được số lượng từng vai, kể cả Ma sói. Dân làng lấp phần còn lại, thanh cân bằng cho biết phe nào lợi thế.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵): separate Music, Effects and Narrator volume, shared by every game on this site.', 'Bảng âm thanh (🎵): chỉnh riêng âm lượng Nhạc, Hiệu ứng và Người dẫn truyện, dùng chung cho mọi game trên trang.'],
            ['fix', 'Every header button fits on narrow phones.', 'Mọi nút trên đầu đều vừa màn hình điện thoại hẹp.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-19',
          items: [
            ['new', 'Five new roles: Witch, Hunter, Cupid (lovers), Fool and Alpha Wolf.', 'Thêm 5 vai mới: Phù thủy, Thợ săn, Cupid (tình nhân), Kẻ ngốc và Sói đầu đàn.'],
            ['new', 'Roles grow with the room: big roles join bigger games, and the app balances wolves and roles so neither side has the edge. The host picks which roles are allowed.', 'Vai tăng theo số người: vai mạnh chỉ có ở ván đông, app tự cân số sói và vai để không phe nào lợi thế. Chủ phòng chọn vai nào được dùng.'],
            ['up', 'Balance meter in the lobby, and several deaths in one night are shown together.', 'Thanh cân bằng ở sảnh chờ, nhiều người chết trong một đêm được hiện cùng lúc.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-19',
          items: [
            ['new', 'Host can end the vote early: players who have not voted simply have no vote.', 'Chủ phòng có thể kết thúc vote sớm: ai chưa vote thì coi như không bỏ phiếu.'],
            ['new', "“What's new” button with this list.", 'Nút xem lịch sử cập nhật (danh sách này).'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-19',
          items: [
            ['new', 'First release: narrator voice, English and Vietnamese, music for each phase, Skip vote.', 'Phát hành bản đầu: giọng dẫn truyện, tiếng Anh và tiếng Việt, nhạc theo từng pha, bỏ phiếu trống (Skip).'],
          ],
        },
      ],
    },
    {
      id: 'minesweeper',
      name: 'Pixel Mines',
      log: [
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-21',
          items: [
            ['fix', 'Player names on the scoreboard no longer blink when the ranking changes.', 'Tên người chơi trên bảng điểm không còn nhấp nháy khi thứ hạng thay đổi.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-20',
          items: [
            ['new', 'Just watch: a button in the lobby and the side panel lets you watch without playing or being ranked. Press Play to join in, even mid-round. Your choice is remembered.', 'Chỉ xem: nút trong phòng chờ và khung bên cạnh cho phép xem mà không chơi, không bị xếp hạng. Bấm Chơi để vào, kể cả giữa vòng. Lựa chọn được ghi nhớ.'],
            ['fix', 'The ? button no longer drops to a second line in the header while the clock is showing.', 'Nút ? không còn bị rớt xuống dòng thứ hai trên đầu trang khi đồng hồ đang chạy.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
            ['new', 'Background music. Turn it down or off in the sound panel.', 'Nhạc nền. Vặn nhỏ hoặc tắt trong bảng âm thanh.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [['new', 'New time option ∞: no time limit; the round ends when everyone clears the field or the host ends it.', 'Thêm lựa chọn thời gian ∞: không giới hạn; vòng kết thúc khi mọi người dọn xong hoặc chủ phòng kết thúc.']],
        },
        {
          v: '1.0',
          d: '2026-12-19',
          items: [
            ['new', 'First release: the whole room races on the same minefield, with the same safe start already open.', 'Phát hành bản đầu: cả phòng đua trên cùng một bãi mìn, mở sẵn cùng một vùng an toàn.'],
            ['new', 'A mine freezes you for 5 seconds instead of ending your game; flags by right-click or Flag mode, and chording on numbers.', 'Dính mìn chỉ bị đóng băng 5 giây chứ không bị loại; cắm cờ bằng chuột phải hoặc Chế độ cắm cờ, bấm vào số để mở nhanh.'],
          ],
        },
      ],
    },
    {
      id: 'spot-diff',
      name: 'Spot the Difference',
      log: [
        {
          v: '2.0',
          d: '2026-12-26',
          items: [
            ['up', 'All pictures redrawn: smooth, bigger and easier on the eyes, no more pixels.', 'Vẽ lại toàn bộ tranh: mượt, to và dễ nhìn hơn, không còn pixel.'],
            ['new', '22 new kinds of scene, 51 in all: safari, jungle, dinosaurs, North Pole, Christmas, funfair, picnic, garden, roadworks, town, Japan, bathroom, living room, toy shop, candy shop, fruit, music, lab, workshop, clothes, study desk and café.', 'Thêm 22 loại cảnh, tổng cộng 51: safari, rừng già, khủng long, Bắc Cực, Giáng Sinh, hội chợ, dã ngoại, khu vườn, công trường, thị trấn, Nhật Bản, phòng tắm, phòng khách, tiệm đồ chơi, tiệm kẹo, trái cây, nhạc cụ, phòng thí nghiệm, xưởng mộc, quần áo, góc học tập và quán ăn.'],
            ['new', 'A new kind of difference: something can be smaller in the right picture.', 'Thêm một kiểu khác biệt mới: đồ vật ở tranh bên phải có thể nhỏ đi.'],
            ['up', 'New layout: the pictures use the full width, with the clock right above them and the scores and cheers right below. Fits a phone without scrolling.', 'Bố cục mới: tranh rộng hết khung, đồng hồ nằm ngay trên, điểm và cổ vũ nằm ngay dưới. Trên điện thoại vừa một màn hình, không phải cuộn.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['new', '19 more kinds of pictures (29 in all): Tết market, school, park, sea floor, forest, space, kitchen, train station, stadium, bedroom, pool, mountains, rice fields, Hội An, castle, Halloween, airport, supermarket and harbour. Every kind now comes once before any repeats.', 'Thêm 19 loại tranh (tổng 29): chợ Tết, trường học, công viên, đáy biển, rừng, vũ trụ, nhà bếp, ga tàu, sân bóng, phòng ngủ, hồ bơi, núi tuyết, đồng lúa, phố cổ Hội An, lâu đài, Halloween, sân bay, siêu thị và bến cảng. Loại nào cũng ra đủ một lượt rồi mới lặp lại.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-22',
          items: [
            ['new', '6 new kinds of pictures: Tết, snow, autumn, farm, desert and night city, with new things to spot (lanterns, fireworks, bánh chưng, snowmen, cows, camels, buses and more). The same scene never comes twice in a row.', '6 loại tranh mới: Tết, tuyết, mùa thu, nông trại, sa mạc và thành phố đêm, kèm nhiều thứ mới để tìm (lồng đèn, pháo hoa, bánh chưng, người tuyết, bò, lạc đà, xe buýt…). Không còn gặp cùng một cảnh hai vòng liền.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-21',
          items: [
            ['fix', 'Player names on the scoreboard no longer blink when the ranking changes.', 'Tên người chơi trên bảng điểm không còn nhấp nháy khi thứ hạng thay đổi.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-20',
          items: [['fix', 'The ? button no longer drops to a second line in the header while the clock is showing.', 'Nút ? không còn bị rớt xuống dòng thứ hai trên đầu trang khi đồng hồ đang chạy.']],
        },
        {
          v: '1.2',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
            ['new', 'Background music. Turn it down or off in the sound panel.', 'Nhạc nền. Vặn nhỏ hoặc tắt trong bảng âm thanh.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [
            ['up', 'Easier-to-read pictures: every object has a dark outline, the ground is less busy and colors stay bright at night.', 'Hình dễ nhìn hơn: mọi đồ vật có viền tối, nền đất bớt rối mắt, ban đêm màu vẫn sáng rõ.'],
            ['up', 'Fairer differences: no more tiny birds or flowers, and a changed color is always clearly different.', 'Điểm khác biệt công bằng hơn: bỏ chim và hoa quá nhỏ, màu bị đổi luôn khác hẳn màu cũ.'],
            ['up', 'Bigger pictures in a normal Free4Talk window.', 'Hình to hơn trong cửa sổ Free4Talk thông thường.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-19',
          items: [
            ['new', 'First release: a new pixel scene every round (day, sunset, night or beach), and the whole room races to spot the differences.', 'Phát hành bản đầu: mỗi vòng một cảnh pixel mới (ngày, hoàng hôn, đêm hoặc biển), cả phòng đua tìm điểm khác biệt.'],
            ['new', 'Rings in each finder’s colour, a 3-second lock after a wrong tap, and missed differences blink at the end of the round.', 'Vòng tròn theo màu người tìm ra, bấm sai bị khoá 3 giây, hết vòng các điểm bị bỏ sót sẽ nhấp nháy.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-link',
      name: 'Pixel Link',
      log: [
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-21',
          items: [
            ['fix', 'Player names on the scoreboard no longer blink when the ranking changes.', 'Tên người chơi trên bảng điểm không còn nhấp nháy khi thứ hạng thay đổi.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-20',
          items: [
            ['new', 'Just watch: a button in the lobby and the side panel lets you watch without playing or being ranked. Press Play to join in, even mid-round. Your choice is remembered.', 'Chỉ xem: nút trong phòng chờ và khung bên cạnh cho phép xem mà không chơi, không bị xếp hạng. Bấm Chơi để vào, kể cả giữa vòng. Lựa chọn được ghi nhớ.'],
            ['fix', 'The ? button no longer drops to a second line in the header while the clock is showing.', 'Nút ? không còn bị rớt xuống dòng thứ hai trên đầu trang khi đồng hồ đang chạy.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
            ['new', 'Background music. Turn it down or off in the sound panel.', 'Nhạc nền. Vặn nhỏ hoặc tắt trong bảng âm thanh.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [
            ['new', 'New time option ∞: no time limit; the round ends when everyone clears the board or the host ends it.', 'Thêm lựa chọn thời gian ∞: không giới hạn; vòng kết thúc khi mọi người xoá xong bàn hoặc chủ phòng kết thúc.'],
            ['up', 'Bigger, sharper animals with a dark outline, so they are much easier to tell apart.', 'Hình con thú to và nét hơn, có viền đậm nên dễ phân biệt hơn nhiều.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-19',
          items: [
            ['new', 'First release: connect matching animals with up to 2 turns, and the whole room races on the same board.', 'Phát hành bản đầu: nối các con thú giống nhau với tối đa 2 lần gấp, cả phòng đua trên cùng một bàn.'],
            ['new', 'When the first player clears the board, everyone else has 30 seconds left. Tiles fall or slide from round 2.', 'Người đầu tiên xoá xong bàn thì những người còn lại chỉ còn 30 giây. Từ vòng 2 các ô rơi hoặc dồn sang.'],
          ],
        },
      ],
    },
    {
      id: 'caro',
      name: 'Pixel Caro',
      log: [
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['new', 'The room owner can take a player who is away out of the line (👁 next to their name, with a confirm step).', 'Chủ phòng có thể đưa người chơi vắng mặt ra khỏi hàng chờ (nút 👁 cạnh tên, có hỏi xác nhận).'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['fix', 'Names in the line and the score table no longer blink when someone guesses the winner.', 'Tên trong hàng chờ và bảng điểm không còn nhấp nháy khi có người đoán người thắng.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-21',
          items: [
            ['new', 'Play against the computer: the host turns it on in the settings (Easy, Normal or Hard) and it waits in the line like everyone else.', 'Chơi với máy: chủ phòng bật trong phần cài đặt (Dễ, Vừa hoặc Khó), máy sẽ xếp hàng chờ như mọi người.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-20',
          items: [
            ['fix', 'The ? button no longer drops to a second line in the header while the clock is showing.', 'Nút ? không còn bị rớt xuống dòng thứ hai trên đầu trang khi đồng hồ đang chạy.'],
            ['new', 'Achievements: 8 to unlock, from your first game to a 3-win streak. Watchers earn one for guessing the winner.', 'Thành tích: 8 thành tích để mở, từ ván đầu tiên đến chuỗi 3 trận thắng. Người xem cũng có thành tích đoán đúng người thắng.'],
            ['new', 'Hats: unlock 8 pixel hats and wear one on your picture next to the board. Pick it in the lobby.', 'Mũ: mở khoá 8 chiếc mũ pixel và đội lên ảnh đại diện cạnh bàn cờ. Chọn trong phòng chờ.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
            ['new', 'Background music. Turn it down or off in the sound panel.', 'Nhạc nền. Vặn nhỏ hoặc tắt trong bảng âm thanh.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-19',
          items: [['fix', 'Clearer numbers in the settings: 2, 3 and 5 no longer look alike.', 'Số trong phần cài đặt dễ đọc hơn: 2, 3 và 5 không còn trông giống nhau.']],
        },
        {
          v: '1.0',
          d: '2026-12-19',
          items: [
            ['new', 'First release: five in a row on a 15×15 or 19×19 board, Blocked-ends (VN) or Free rule, a time limit per move.', 'Phát hành bản đầu: 5 quân liền trên bàn 15×15 hoặc 19×19, luật Chặn 2 đầu hoặc Tự do, giới hạn thời gian mỗi nước.'],
            ['new', 'A line of challengers: winner stays (or both rotate), with a scoreboard and win streaks.', 'Hàng chờ thách đấu: thắng ở lại (hoặc cả hai xuống), có bảng điểm và chuỗi thắng.'],
            ['new', 'Watchers guess the winner before move 6 and send cheers.', 'Người xem đoán người thắng trước nước thứ 6 và gửi emoji cổ vũ.'],
          ],
        },
      ],
    },
    {
      id: 'moonbase',
      name: 'Moonbase Mole',
      log: [
        {
          v: '1.10',
          d: '2026-12-23',
          items: [
            ['fix', 'Busy rooms: one player\'s glitch no longer freezes the picture for everyone', 'Phòng đông: lỗi của một người không còn làm đứng hình cả phòng'],
          ],
        },
        {
          v: '1.9',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['new', 'Watching or out of the game? Follow any player still in it: ◀ name ▶ at the top (or Tab / Shift+Tab). The 🕊 button or any move key goes back to the free camera.', 'Đang xem hoặc đã bị loại? Theo dõi bất kỳ người nào còn chơi: ◀ tên ▶ ở trên cùng (hoặc Tab / Shift+Tab). Nút 🕊 hoặc bấm phím di chuyển để về camera tự do.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-22',
          items: [
            ['fix', 'Sabotage opens a few seconds before the alarm bell after the start and after each meeting, so the two countdowns no longer end together.', 'Phá hoại mở sớm hơn chuông vài giây sau lúc bắt đầu và sau mỗi cuộc họp, hai đồng hồ đếm ngược không còn hết cùng lúc.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-21',
          items: [
            ['fix', 'Names on the vote screen no longer blink when someone votes.', 'Tên trên màn hình bỏ phiếu không còn nhấp nháy khi có người bỏ phiếu.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['fix', 'The Fix wiring panel no longer fills the whole screen on computers.', 'Bảng Nối dây không còn phình to hết màn hình trên máy tính.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-20',
          items: [['fix', 'The ? button no longer drops to a second line in the header while the clock is showing.', 'Nút ? không còn bị rớt xuống dòng thứ hai trên đầu trang khi đồng hồ đang chạy.']],
        },
        {
          v: '1.3',
          d: '2026-12-20',
          items: [
            ['new', 'The game goes on when the host leaves or reloads: the next player takes over, and everyone keeps their role and tasks.', 'Chủ phòng rời hoặc tải lại trang thì ván vẫn tiếp tục: người kế tiếp điều khiển, mọi người giữ nguyên vai và nhiệm vụ.'],
            ['new', 'Scoreboard for the room: wins, win streak, tasks done and shutdowns, plus the best players of each game.', 'Bảng thành tích của phòng: số ván thắng, chuỗi thắng, nhiệm vụ đã làm, số robot đã tắt, và người nổi bật mỗi ván.'],
            ['new', 'Hats! Unlock 9 hats by playing and winning, then wear one in the lobby.', 'Mũ! Chơi và thắng để mở khoá 9 chiếc mũ, rồi đội trong phòng chờ.'],
            ['new', 'Tips for your first games, and action buttons glow when you can use them.', 'Gợi ý cho mấy ván đầu, và nút hành động sáng lên khi dùng được.'],
            ['new', 'Music for the lobby, the base, meetings and the ending, footsteps and an airlock sound when someone is thrown out.', 'Nhạc cho phòng chờ, căn cứ, cuộc họp và kết thúc, tiếng bước chân và tiếng cửa khoang khi có người bị đuổi.'],
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-20',
          items: [['fix', 'Tapping a task card again right after finishing it no longer causes an error.', 'Bấm tiếp vào thẻ nhiệm vụ ngay sau khi làm xong không còn gây lỗi.']],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [['fix', 'Vietnamese titles (your role, Shut down, who won) now show every accent.', 'Tiêu đề tiếng Việt (vai của bạn, Bị tắt máy, đội thắng) đã hiện đủ dấu.']],
        },
        {
          v: '1.0',
          d: '2026-12-20',
          items: [
            ['new', 'First release: robots walk freely around a moon base with keys or an on-screen joystick, do tasks and hunt the Mole hiding among them.', 'Phát hành bản đầu: các robot đi lại tự do trong trạm mặt trăng bằng bàn phím hoặc cần điều khiển trên màn hình, làm nhiệm vụ và truy tìm Nội gián.'],
            ['new', 'Walls block your view, wrecks start a meeting, and the alarm bell calls one too. Talk in the room, then vote.', 'Tường che tầm nhìn, thấy xác robot hoặc rung chuông là cả trạm vào họp. Nói chuyện trong phòng rồi bỏ phiếu.'],
            ['new', 'Six task minigames, two sabotages (lights out, core meltdown) and ghosts who keep working.', 'Sáu minigame nhiệm vụ, hai kiểu phá hoại (cúp điện, quá nhiệt lõi) và hồn ma vẫn làm nhiệm vụ tiếp.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-blast',
      name: 'Pixel Blast',
      log: [
        {
          v: '1.11',
          d: '2026-12-23',
          items: [
            ['fix', 'Busy rooms: one player\'s glitch no longer freezes the picture for everyone', 'Phòng đông: lỗi của một người không còn làm đứng hình cả phòng'],
          ],
        },
        {
          v: '1.10',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.9',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['fix', 'Runs lighter on slow computers and phones: a smaller canvas on big screens, and if frames still come slowly the game switches to a lighter mode by itself.', 'Nhẹ hơn trên máy yếu: canvas nhỏ hơn trên màn hình lớn, và nếu vẫn giật thì game tự chuyển sang chế độ nhẹ.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-21',
          items: [
            ['fix', 'Player names on the scoreboard no longer blink when the ranking changes.', 'Tên người chơi trên bảng điểm không còn nhấp nháy khi thứ hạng thay đổi.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['new', 'Six maps: Classic, Ice Rink, Factory, Volcano, Garden and Fortress. The host picks one in Settings, or 🎲 Mix for a new map every round.', 'Sáu bản đồ: Cổ điển, Sân băng, Nhà máy, Núi lửa, Khu vườn và Pháo đài. Chủ phòng chọn trong Cài đặt, hoặc 🎲 Ngẫu nhiên để mỗi ván một bản đồ.'],
            ['new', 'New things in the arena: 🧊 ice you slide on, ⏩ conveyor belts, 🌋 lava vents that glow and then erupt, 🪨 stone blocks that take two blasts, and a second pair of teleport pads.', 'Vật thể mới: 🧊 mặt băng trơn trượt, ⏩ băng chuyền, 🌋 miệng núi lửa sáng lên rồi phun lửa, 🪨 khối đá phải nổ 2 lần mới vỡ, và thêm một cặp cổng dịch chuyển.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-21',
          items: [
            ['fix', 'Came in during a match? The side panel now has the Just watch button, so you are not put in the next match unless you want to play.', 'Vào giữa trận? Bảng bên cạnh giờ có nút Chỉ xem, nên bạn không bị tự xếp vào trận sau nếu không muốn chơi.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-20',
          items: [
            ['new', 'Just watch: a button in the lobby and on the end card keeps you out of the next matches while you watch the whole arena. Your choice is remembered.', 'Chỉ xem: nút trong phòng chờ và ở màn kết thúc giúp bạn đứng ngoài các trận tới và xem toàn bộ sàn đấu. Lựa chọn được ghi nhớ.'],
            ['new', 'Achievements: 8 to unlock, from your first blast to winning 5 matches. See them in the lobby; tap one to see what it needs.', 'Thành tích: 8 thành tích để mở, từ lần hạ đầu tiên đến vô địch 5 trận. Xem trong phòng chờ; bấm vào để xem điều kiện.'],
            ['new', 'Hats: unlock 8 pixel hats and wear one in the arena for everyone to see.', 'Mũ: mở khoá 8 chiếc mũ pixel và đội trong sàn đấu cho mọi người cùng thấy.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-20',
          items: [['fix', 'The ? button no longer drops to a second line in the header while the clock is showing.', 'Nút ? không còn bị rớt xuống dòng thứ hai trên đầu trang khi đồng hồ đang chạy.']],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [
            ['new', 'Sound panel (🎵 in the header): separate Music and Effects volume. The setting is shared by every game on this site.', 'Bảng âm thanh (nút 🎵 trên đầu): chỉnh riêng âm lượng Nhạc và Hiệu ứng. Cài đặt dùng chung cho mọi game trên trang.'],
            ['new', 'Background music. Turn it down or off in the sound panel.', 'Nhạc nền. Vặn nhỏ hoặc tắt trong bảng âm thanh.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-20',
          items: [
            ['new', 'First release: up to 8 players drop bombs, break crates and grab power-ups in one arena. Last one standing wins the round.', 'Phát hành bản đầu: tối đa 8 người đặt bom, phá thùng, nhặt vật phẩm trong một sàn đấu. Ai trụ lại cuối cùng thắng ván.'],
            ['new', 'Sudden death: when the clock runs out, blocks fall from the edges inward.', 'Đấu sinh tử: hết giờ, các khối đá rơi từ mép vào giữa sàn.'],
            ['new', 'Power-ups from crates: more bombs, longer blasts, faster feet and a shield that takes one blast.', 'Vật phẩm trong thùng: thêm bom, nổ xa hơn, chạy nhanh hơn và khiên đỡ một vụ nổ.'],
            ['new', 'Hide in bushes, set off barrels for chain blasts, and jump between teleport pads.', 'Trốn trong bụi cỏ, kích nổ thùng nổ để nổ dây chuyền, và nhảy qua lại giữa hai cổng dịch chuyển.'],
            ['new', 'Practice in the lobby: walk around and try bombs while you wait.', 'Tập trong phòng chờ: đi lại và thử đặt bom trong lúc chờ.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-turf',
      name: 'Pixel Turf',
      log: [
        {
          v: '1.7',
          d: '2026-12-23',
          items: [
            ['fix', 'Busy rooms: one player\'s glitch no longer freezes the picture for everyone', 'Phòng đông: lỗi của một người không còn làm đứng hình cả phòng'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-22',
          items: [
            ['fix', 'Runs lighter on slow computers and phones: a smaller canvas on big screens, and if frames still come slowly the game switches to a lighter mode by itself.', 'Nhẹ hơn trên máy yếu: canvas nhỏ hơn trên màn hình lớn, và nếu vẫn giật thì game tự chuyển sang chế độ nhẹ.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-21',
          items: [
            ['fix', 'Came in during a match? The side panel now has the Just watch button, so you are not put in the next match unless you want to play.', 'Vào giữa trận? Bảng bên cạnh giờ có nút Chỉ xem, nên bạn không bị tự xếp vào trận sau nếu không muốn chơi.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [
            ['new', 'Just watch: a button in the lobby and on the end card keeps you out of the next matches while you watch the whole floor. Your choice is remembered.', 'Chỉ xem: nút trong phòng chờ và ở màn kết thúc giúp bạn đứng ngoài các trận tới và xem toàn bộ sàn. Lựa chọn được ghi nhớ.'],
            ['new', 'Achievements: 8 to unlock (tiles painted, rival tiles taken, power-ups, awards and wins). See them in the lobby.', 'Thành tích: 8 thành tích để mở (số ô đã tô, ô cướp của đối thủ, vật phẩm, giải cá nhân và số trận thắng). Xem trong phòng chờ.'],
            ['new', 'Hats: unlock 8 pixel hats and wear one on the floor for everyone to see.', 'Mũ: mở khoá 8 chiếc mũ pixel và đội trên sàn cho mọi người cùng thấy.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-20',
          items: [
            ['new', 'First release: two teams run around one floor and every tile they step on turns their colour. When time runs out, the team with the most tiles wins.', 'Phát hành bản đầu: hai đội chạy quanh sàn, ô nào bước qua sẽ đổi sang màu đội mình. Hết giờ, đội phủ nhiều ô hơn thắng.'],
            ['new', 'Run faster on your own colour and slower on the other team’s.', 'Đi trên màu đội mình nhanh hơn, trên màu đội kia chậm hơn.'],
            ['new', 'Power-ups: paint bomb with a sticky blob, speed boost and a wide roller.', 'Vật phẩm: bom sơn để lại vũng sơn dính, tăng tốc và lăn sơn tô rộng.'],
            ['new', 'Solo mode for up to 6 players, the score hidden in the last 10 seconds, and three awards at the end.', 'Chế độ Mỗi người một màu cho tối đa 6 người, giấu điểm 10 giây cuối và 3 giải cá nhân cuối trận.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-snake',
      name: 'Pixel Snake',
      log: [
        {
          v: '1.10',
          d: '2026-12-23',
          items: [
            ['fix', 'Busy rooms: one player\'s glitch no longer freezes the picture for everyone', 'Phòng đông: lỗi của một người không còn làm đứng hình cả phòng'],
          ],
        },
        {
          v: '1.9',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-21',
          items: [
            ['fix', 'Player names on the scoreboard no longer blink when the ranking changes.', 'Tên người chơi trên bảng điểm không còn nhấp nháy khi thứ hạng thay đổi.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['fix', 'Runs lighter on slow computers and phones: the board is drawn once instead of every frame, a smaller canvas on big screens, and a lighter mode that turns on by itself when frames come slowly.', 'Nhẹ hơn trên máy yếu: bàn chơi chỉ vẽ một lần thay vì mỗi khung hình, canvas nhỏ hơn trên màn hình lớn, và tự chuyển sang chế độ nhẹ khi bị giật.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-21',
          items: [
            ['fix', 'Bots are beatable now: they get distracted, slip up now and then, stay a little shorter than the longest player and keep out of your way.', 'Bot giờ có thể thắng được: thỉnh thoảng lơ đãng, đi sai, luôn ngắn hơn người chơi dài nhất một chút và tránh đường bạn.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-21',
          items: [
            ['fix', 'Came in during a match? The side panel now has the Just watch button, so you are not put in the next match unless you want to play.', 'Vào giữa trận? Bảng bên cạnh giờ có nút Chỉ xem, nên bạn không bị tự xếp vào trận sau nếu không muốn chơi.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-20',
          items: [
            ['new', 'Just watch: a button in the lobby and on the end card keeps you out of the next matches while you watch the whole board. Your choice is remembered.', 'Chỉ xem: nút trong phòng chờ và ở màn kết thúc giúp bạn đứng ngoài các trận tới và xem toàn bộ bàn chơi. Lựa chọn được ghi nhớ.'],
            ['new', 'Hats: every badge now unlocks a pixel hat for your snake. Pick one in the lobby; everyone sees it on your snake’s head.', 'Mũ: mỗi huy hiệu giờ mở khoá một chiếc mũ pixel cho rắn của bạn. Chọn trong phòng chờ; mọi người đều thấy trên đầu rắn.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [
            ['new', 'Badges: 9 badges to unlock (longest snake, fruit eaten, rounds and matches won…). See them in the lobby; tap one to see what it needs.', 'Huy hiệu: 9 huy hiệu để mở (rắn dài nhất, số trái cây đã ăn, số ván và trận thắng…). Xem trong phòng chờ; bấm vào một huy hiệu để xem điều kiện.'],
            ['new', 'Your record (matches, wins, best length) is kept in this browser.', 'Thành tích của bạn (số trận, số lần vô địch, độ dài kỷ lục) được lưu trên trình duyệt này.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-20',
          items: [
            ['new', 'First release: up to 8 snakes on one board. Eat fruit to grow; hit a wall or a body and you are out. The last snake alive wins the round.', 'Phát hành bản đầu: tối đa 8 con rắn trên cùng một bàn. Ăn trái cây để dài ra; đâm vào tường hay thân rắn là bị loại. Con cuối cùng còn sống thắng ván.'],
            ['new', 'Hold Space to boost, at the cost of one length a second. Crashed snakes turn into fruit.', 'Giữ Space để tăng tốc, đổi lại mỗi giây mất 1 ô. Rắn bị loại rã thành trái cây.'],
            ['new', 'The host can add 1–3 bots, and pick a match of 3 or 5 rounds.', 'Chủ phòng thêm được 1–3 rắn máy và chọn trận 3 hoặc 5 ván.'],
            ['new', 'Swipe or arrow buttons on phones, and a practice snake in the lobby.', 'Vuốt hoặc bấm nút mũi tên trên điện thoại, và có rắn tập trong phòng chờ.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-football',
      name: 'Pixel Football',
      log: [
        {
          v: '1.9',
          d: '2026-12-23',
          items: [
            ['fix', 'Busy rooms: one player\'s glitch no longer freezes the picture for everyone', 'Phòng đông: lỗi của một người không còn làm đứng hình cả phòng'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['fix', 'The ball no longer gets stuck in a corner: when a player pins it there, it slips out along the line.', 'Bóng không còn bị kẹt ở góc sân: khi bị người chơi ép vào góc, bóng trượt ra dọc theo đường biên.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers from the next match (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem từ trận sau (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-21',
          items: [
            ['fix', 'Player names no longer blink when someone scores.', 'Tên người chơi không còn nhấp nháy khi có bàn thắng.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-21',
          items: [
            ['fix', 'Runs lighter on slow computers and phones: a smaller canvas on big screens, and if frames still come slowly the game switches to a lighter mode by itself.', 'Nhẹ hơn trên máy yếu: canvas nhỏ hơn trên màn hình lớn, và nếu vẫn giật thì game tự chuyển sang chế độ nhẹ.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-21',
          items: [
            ['new', 'Just watch is remembered, and if you come in during a match the side panel lets you choose to watch or play the next one.', 'Lựa chọn Chỉ xem được ghi nhớ; vào giữa trận thì bảng bên cạnh cho bạn chọn xem hay chơi trận sau.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-20',
          items: [
            ['fix', 'Players stay on the pitch: you can no longer run past the lines or behind a goal.', 'Người chơi luôn ở trong sân: không còn chạy ra ngoài vạch hay ra sau khung thành.'],
            ['fix', 'Smoother, quicker ball: your touches and shots count right away for everyone, and the game updates more often.', 'Bóng mượt và nhanh hơn: cú chạm và cú sút của bạn được tính ngay cho mọi người, game cập nhật dày hơn.'],
            ['fix', 'The match no longer slows down when the host switches to another tab.', 'Trận không còn bị chậm khi chủ phòng chuyển sang tab khác.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-20',
          items: [
            ['new', 'First release: top-down team football for up to 8 players, Red against Blue. Run into the ball to dribble, hold kick to shoot.', 'Phát hành bản đầu: bóng đá nhìn từ trên xuống cho tối đa 8 người, Đỏ đấu Xanh. Chạy vào bóng để dẫn, giữ nút sút để sút.'],
            ['new', 'The host picks the match length, a goal limit and a golden goal when it ends level. Goals, assists and own goals go in the match log.', 'Chủ phòng chọn thời gian trận, số bàn để thắng và bàn thắng vàng khi hoà. Bàn thắng, kiến tạo và phản lưới nhà được ghi lại.'],
            ['new', '8 achievements and 9 hats to unlock. Pick your hat in the lobby: everyone sees it on the pitch.', '8 thành tích và 9 chiếc mũ để mở khoá. Chọn mũ trong phòng chờ: mọi người đều thấy trên sân.'],
            ['new', 'If the host leaves, another player carries the match on.', 'Chủ phòng rời đi thì người khác điều khiển trận tiếp.'],
          ],
        },
      ],
    },
    {
      id: 'bouncy-heads',
      name: 'Bouncy Heads',
      log: [
        {
          v: '1.6',
          d: '2026-12-23',
          items: [
            ['fix', 'Busy rooms: one player\'s glitch no longer freezes the picture for everyone', 'Phòng đông: lỗi của một người không còn làm đứng hình cả phòng'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-22',
          items: [
            ['up', 'The 👁 button now asks for confirmation first, so a mis-tap never moves a player to the watchers.', 'Nút 👁 giờ hỏi xác nhận trước, bấm nhầm sẽ không chuyển người chơi sang xem.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-21',
          items: [
            ['new', 'The room owner can move a player who is away to the watchers from the next match (👁 next to their name).', 'Chủ phòng có thể chuyển người chơi vắng mặt sang chế độ xem từ trận sau (nút 👁 cạnh tên).'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-21',
          items: [
            ['fix', 'Runs lighter on slow computers and phones: a smaller canvas on big screens, and if frames still come slowly the game switches to a lighter mode by itself.', 'Nhẹ hơn trên máy yếu: canvas nhỏ hơn trên màn hình lớn, và nếu vẫn giật thì game tự chuyển sang chế độ nhẹ.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-21',
          items: [
            ['new', 'Just watch: a button in the lobby, on the end card and in the side panel keeps you out of the queue until you want to play. Your choice is remembered.', 'Chỉ xem: nút ở phòng chờ, màn kết thúc và bảng bên cạnh giúp bạn đứng ngoài hàng chờ cho tới khi muốn chơi. Lựa chọn được ghi nhớ.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-20',
          items: [
            ['new', 'First release: side-on football with big heads and a bouncy ball. Run, jump, head and kick it into the other goal, 1 v 1 or 2 v 2.', 'Phát hành bản đầu: bóng đá nhìn ngang, đầu to, bóng nảy. Chạy, nhảy, đánh đầu và sút vào khung thành đối thủ, 1 đấu 1 hoặc 2 đấu 2.'],
            ['new', 'Winner stays on: the losers go to the back of the queue and the next players come in.', 'Thắng thì ở lại sân: người thua về cuối hàng chờ, người kế tiếp vào sân.'],
            ['new', '8 achievements and 9 hats to unlock, shown on your head for everyone.', '8 thành tích và 9 chiếc mũ để mở khoá, đội trên đầu cho mọi người cùng thấy.'],
            ['new', 'Keyboard on computers, ◀ ▶ ⤒ ⚽ buttons on phones. If the host leaves, another player carries the match on.', 'Bàn phím trên máy tính, nút ◀ ▶ ⤒ ⚽ trên điện thoại. Chủ phòng rời đi thì người khác điều khiển trận tiếp.'],
          ],
        },
      ],
    },
    {
      id: 'heart-parade',
      name: 'Heart Parade',
      log: [
        {
          v: '1.6',
          d: '2026-12-23',
          items: [
            ['fix', 'Busy rooms: one player\'s glitch no longer freezes the picture for everyone', 'Phòng đông: lỗi của một người không còn làm đứng hình cả phòng'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-22',
          items: [
            ['new', 'Watching a match? Follow one player from floor to floor: ◀ name ▶ at the bottom (or Tab / Shift+Tab). The 🗺 button or tapping the map goes back to picking a floor.', 'Đang xem trận? Theo dõi một người chơi qua các tầng: ◀ tên ▶ ở dưới (hoặc Tab / Shift+Tab). Nút 🗺 hoặc chạm bản đồ để quay lại chọn tầng.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-22',
          items: [
            ['fix', 'Runs lighter on slow computers and phones: a smaller canvas on big screens, and if frames still come slowly the game switches to a lighter mode by itself.', 'Nhẹ hơn trên máy yếu: canvas nhỏ hơn trên màn hình lớn, và nếu vẫn giật thì game tự chuyển sang chế độ nhẹ.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-21',
          items: [
            ['fix', 'Player names on the scoreboard no longer blink when the ranking changes.', 'Tên người chơi trên bảng điểm không còn nhấp nháy khi thứ hạng thay đổi.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-21',
          items: [
            ['new', 'Play solo: start a match on your own and beat your record for each match length.', 'Chơi một mình: vào trận một mình và phá kỷ lục của chính bạn cho từng độ dài trận.'],
            ['up', 'Clearer charming: a bright beam from your hands, a glowing outline on the boy you charm, hearts floating up and a burst when he joins your line.', 'Thu phục dễ nhìn hơn: tia sáng nối từ tay bạn, viền phát sáng quanh bạn nam đang bị thu phục, tim bay lên và nổ tim khi bạn ấy theo bạn.'],
            ['up', 'Easier aiming: the beam reaches further, picks whoever is in front of you, and corner marks show who it will lock on.', 'Nhắm dễ hơn: tia chiếu xa hơn, ưu tiên người trước mặt, khung 4 góc cho biết tia sẽ khoá ai.'],
            ['up', 'Out of energy is easy to spot: a bar under your feet, a sign on the energy bar and a countdown on the heart button.', 'Dễ thấy khi hết năng lượng: thanh dưới chân, dấu hiệu trên thanh năng lượng và đếm ngược trên nút tim.'],
            ['up', 'More boys with many new looks, spread evenly over the three floors; new boys keep walking in without crowding a hallway.', 'Nhiều bạn nam hơn với rất nhiều ngoại hình mới, rải đều 3 tầng; luôn có bạn mới đi vào mà hành lang không bị chật.'],
            ['fix', 'Bots play easier, and a match has no bots unless the host adds them.', 'Máy chơi dễ hơn, và trận không có máy trừ khi chủ phòng thêm vào.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-20',
          items: [
            ['new', 'First release: walk the hallways of a three-floor school and hold the heart beam on a boy until his hearts fill. He joins the line behind you; most points when the bell rings wins.', 'Phát hành bản đầu: đi dọc hành lang ngôi trường 3 tầng, giữ tia tình yêu vào một bạn nam cho đến khi đầy tim. Bạn ấy xếp hàng theo bạn; chuông reo, ai nhiều điểm nhất thắng.'],
            ['new', 'Three kinds of boys: plain (1 point), stylish (2) and hot boys with a golden glow (3). Take the stairs at the end of a hallway to change floor.', 'Ba hạng bạn nam: bình thường (1 điểm), sành điệu (2) và hot boy có hào quang vàng (3). Đi tới cuối hành lang để lên hoặc xuống cầu thang.'],
            ['new', 'Beam a rival to take the last boy in her line. Two beams on each other, or on one boy, start a tapping duel.', 'Chiếu tia vào đối thủ để cướp người cuối hàng. Hai tia chiếu vào nhau, hoặc cùng chiếu một bạn nam, thì thành đấu bấm.'],
            ['new', 'Hot girls come running when someone charms a hot boy. Bots, chocolate for energy, 9 achievements and hats.', 'Hot girl chạy tới khi có người thu phục hot boy. Có người chơi máy, sô-cô-la hồi năng lượng, 9 thành tích và mũ.'],
          ],
        },
      ],
    },
    {
      id: 'dice-tycoon',
      name: 'Dice Tycoon',
      log: [
        {
          v: '2.6',
          d: '2026-12-22',
          items: [
            ['fix', 'The game over card shows the winner\'s name again instead of a code.', 'Thẻ kết thúc ván hiện lại tên người thắng thay vì một dòng mã.'],
          ],
        },
        {
          v: '2.5',
          d: '2026-12-22',
          items: [
            ['up', 'Monopolies are easy to spot: every plot of a whole colour group gets a gold block crown, and the player list shows 👑 (×n) for each group owned.', 'Dễ nhận ra độc quyền: mọi ô của khu màu trọn bộ có vương miện vàng, danh sách người chơi hiện 👑 (×n) theo số khu sở hữu.'],
          ],
        },
        {
          v: '2.4',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 next to the zoom buttons and pick an emoji; it pops up over your piece for everyone (watchers too, with their name).', 'Thả cảm xúc: bấm 😊 cạnh nút zoom rồi chọn emoji, emoji bật lên trên nhân vật của bạn cho cả phòng thấy (người xem cũng thả được, kèm tên).'],
          ],
        },
        {
          v: '2.3',
          d: '2026-12-22',
          items: [
            ['new', 'A much bigger wardrobe: 22 hats, 18 outfits and a new Extras row (glasses, beard, scarf, cape, backpack, tail, wings…).', 'Tủ đồ lớn hơn nhiều: 22 mũ, 18 bộ áo và hàng Phụ kiện mới (kính, râu, khăn, áo choàng, ba lô, đuôi, đôi cánh…).'],
            ['new', '16 one-tap costumes: ninja, pirate, wizard, Santa, cowboy, detective, áo dài, Viking, cat, bunny, gamer, footballer, knight, astronaut, robot, royal.', '16 bộ đồ mặc bằng 1 chạm: ninja, cướp biển, phù thủy, ông già Noel, cao bồi, thám tử, áo dài, Viking, mèo, thỏ, game thủ, cầu thủ, hiệp sĩ, phi hành gia, người máy, hoàng gia.'],
            ['up', 'Friendlier faces, and the preview stays in view while you scroll the wardrobe.', 'Gương mặt dễ thương hơn, khung xem trước luôn hiện khi cuộn tủ đồ.'],
            ['fix', 'While the build popup is open after a double, the "tap to roll" prompt no longer shows behind it.', 'Khi popup xây nhà đang mở sau lượt đổ đôi, lời nhắc "bấm để đổ" không còn hiện phía sau nữa.'],
          ],
        },
        {
          v: '2.2',
          d: '2026-12-22',
          items: [
            ['up', 'In debt, a popup lists every way to raise cash (sell a house, mortgage, sell a plot), cheapest first, with what each one costs you; the list scrolls.', 'Khi mắc nợ, popup liệt kê mọi cách gom tiền (bán nhà, cầm cố, bán đất), cách ít thiệt nhất ở trên cùng, ghi rõ thiệt bao nhiêu; danh sách cuộn được.'],
            ['up', 'No more pressing End turn: suggestions count down and the turn ends by itself (End turn 8 s, build / buyout popups 10 s, paused while you look at a plot); turning a popup down ends the turn if nothing else is left.', 'Không cần bấm Kết thúc lượt nữa: gợi ý có đếm ngược và tự kết thúc lượt (Kết thúc lượt 8 giây, popup xây nhà / mua lại 10 giây, tạm dừng khi đang xem ô đất); từ chối popup mà không còn gợi ý nào thì kết thúc lượt luôn.'],
          ],
        },
        {
          v: '2.1',
          d: '2026-12-22',
          items: [
            ['up', 'Build when you stop on your own plot: a popup offers 1 house or several at once. Up to 2 houses on any plot, 3 with 2 plots of its colour, a 4th house and a hotel with the whole group.', 'Xây nhà khi dừng ở ô của mình: popup cho xây 1 hoặc nhiều nhà một lần. Mọi ô tối đa 2 nhà, có 2 ô cùng khu thì 3 nhà, đủ khu thì nhà thứ 4 và khách sạn.'],
            ['up', 'Houses and hotels are drawn in the owner\'s colour; a plot with no houses gets a flag in the owner\'s colour.', 'Nhà và khách sạn mang màu của chủ; ô chưa có nhà cắm cờ màu của chủ.'],
          ],
        },
        {
          v: '2.0',
          d: '2026-12-22',
          items: [
            ['up', 'Faster games: own 2 plots of a colour group to build up to 3 houses on them; the whole group still doubles empty-plot rent and unlocks the 4th house and the hotel.', 'Ván nhanh hơn: có 2 ô cùng khu màu là xây được tối đa 3 nhà trên các ô đó; đủ cả khu vẫn được thuê gấp đôi khi đất trống và mở nhà thứ 4, khách sạn.'],
            ['up', 'Games last 30 minutes by default (new 30 and 45 min choices); when time is up the richest player wins.', 'Ván mặc định 30 phút (thêm lựa chọn 30 và 45 phút); hết giờ người giàu nhất thắng.'],
            ['fix', 'Houses or mortgages on a rival\'s plots in the same colour group no longer block your own building or mortgaging.', 'Nhà hoặc đất cầm cố của người khác trong cùng khu màu không còn chặn bạn xây nhà hay cầm cố ô của mình.'],
          ],
        },
        {
          v: '1.9',
          d: '2026-12-22',
          items: [
            ['new', 'See where you are going: the goal tile lights up in your colour with a ring and arrow, then your figure walks there.', 'Thấy trước ô sẽ đến: ô đích sáng màu của bạn kèm vòng và mũi tên, rồi nhân vật mới đi tới.'],
            ['new', 'Lucky Wheel weather: fireworks when the wheel helps you, rain and lightning when it hurts (lighter on slow devices).', 'Thời tiết Vòng quay: pháo hoa khi được lợi, mưa bão sấm chớp khi bị hại (nhẹ hơn trên máy yếu).'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['up', 'Longer dice roll: the dice are thrown higher, bounce three times and clack on every bounce.', 'Đổ xúc xắc lâu hơn: xúc xắc tung cao hơn, nảy ba lần và kêu lách cách mỗi lần nảy.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-22',
          items: [
            ['up', 'Landing on a plot opens a clear popup: buy a free plot, or "Buy {plot} from {owner}" with the buyout price, its houses and rent.', 'Dừng ở ô đất sẽ hiện popup rõ ràng: mua ô trống, hoặc "Mua lại {ô} từ {chủ}" kèm giá mua lại, số nhà và tiền thuê.'],
            ['up', 'Much bigger tap area to roll: anywhere in the glowing circle around the dice, or the label.', 'Vùng bấm để đổ lớn hơn nhiều: bấm bất cứ đâu trong vòng sáng quanh xúc xắc hoặc vào nhãn.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['up', 'Tap the glowing dice in the middle of the board to roll; the Roll button is gone.', 'Bấm vào hai viên xúc xắc phát sáng giữa bàn để đổ; không còn nút Đổ ở rìa màn hình.'],
            ['new', 'Zoom in and out (+ / − buttons, mouse wheel or pinch) and drag the board around to see tiles up close.', 'Phóng to, thu nhỏ (nút + / −, con lăn chuột hoặc chụm hai ngón) và kéo bàn cờ để xem rõ từng ô.'],
            ['new', 'Bankruptcy now has its own moment: the figure topples, grey sparks and a big BANKRUPT! banner.', 'Phá sản có hiệu ứng riêng: nhân vật ngã xuống, tia xám và bảng PHÁ SẢN! lớn.'],
            ['fix', 'Lucky Wheel "everyone pays you / you pay everyone" only counts players still in the game, never takes more than someone has, and shows the total.', 'Vòng quay "mọi người trả bạn / bạn trả mọi người" chỉ tính người còn trong ván, không lấy quá số tiền đang có và hiện tổng tiền.'],
            ['fix', 'Player names and messages line up: a name ends its line or sits centred on its own line, in the right size.', 'Tên người chơi và thông điệp thẳng hàng: tên đứng cuối dòng hoặc nằm giữa trên dòng riêng, đúng cỡ chữ.'],
            ['up', 'The square in the top corner is a proper pixel sun again.', 'Ô vuông ở góc trên được vẽ lại thành mặt trời pixel.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-22',
          items: [
            ['up', 'Houses you can count: 1 to 4 little houses stand on the colour strip, and a hotel is a big red building.', 'Nhà đếm được: 1 đến 4 ngôi nhà nhỏ đứng trên dải màu, khách sạn là tòa nhà đỏ lớn.'],
            ['up', 'Plots are tinted with their group colour, and a monopoly group gets gold-striped strips and a gold rim.', 'Ô đất được tô theo màu khu; khu độc quyền có dải màu sọc vàng và viền vàng.'],
            ['up', 'Player names without boxes: a colour mark in sentences; above the figures a white outlined name with a colour bar, stacked when players share a tile.', 'Tên người chơi không còn đóng khung: dấu màu trong câu; trên đầu nhân vật là tên trắng viền đậm kèm vạch màu, xếp tầng khi đứng chung ô.'],
            ['up', 'Smoother walking on slow devices (moves run on the GPU, steps no longer stutter) and a slower Lucky Wheel.', 'Đi quân mượt hơn trên máy yếu (chạy bằng GPU, hết khựng giữa các ô) và Vòng quay may mắn quay chậm hơn.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-22',
          items: [
            ['new', 'Buy a rival\'s plot on your turn: tap their plot and pay 150% of plot + houses.', 'Mua lại đất của người khác trong lượt mình: bấm vào ô của họ, trả 150% giá đất + tiền nhà.'],
            ['up', 'Build houses or a hotel on any plot of a colour group you fully own — the even-building rule is gone.', 'Xây nhà hoặc khách sạn trên bất kỳ ô nào của khu màu mình sở hữu trọn — bỏ luật xây đều.'],
            ['new', 'More ways to win: a lobby wealth goal (3B / 5B / 10B) and Monopoly (hotels on every plot of a 3+ plot colour group).', 'Thêm cách thắng: mục tiêu tài sản ở phòng chờ (3B / 5B / 10B) và Độc quyền (khách sạn kín cả khu màu từ 3 ô trở lên).'],
            ['fix', 'The plot popup now says why you cannot build there (need the whole group, a plot is mortgaged, not enough money).', 'Bảng đất giờ ghi rõ vì sao chưa xây được (chưa đủ khu màu, còn đất cầm cố, không đủ tiền).'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-21',
          items: [
            ['up', 'Money in millions and billions (200M, 1.5B) for a real tycoon feel.', 'Tiền tính bằng triệu và tỷ (200M, 1,5B) cho đúng chất đại gia.'],
            ['new', 'Vietnamese board now spans the whole country, north to south: Núi Cấm, Mũi Né, Phú Quốc, Đà Lạt, Bản Giốc and more.', 'Bàn cờ tiếng Việt trải dài Bắc – Trung – Nam: Núi Cấm, Mũi Né, Phú Quốc, Đà Lạt, Bản Giốc…'],
            ['up', 'Gentler rent for 4 houses and hotels, so one unlucky stop no longer ends your game.', 'Tiền thuê 4 nhà và khách sạn nhẹ hơn, không còn cảnh dừng một lần là phá sản.'],
            ['fix', 'Lucky Wheel labels no longer spill out of their slices.', 'Chữ trên Vòng quay may mắn không còn tràn ra ngoài.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-21',
          items: [
            ['new', 'The Lucky Wheel replaces Chance: everyone watches it spin and land on the prize.', 'Vòng quay may mắn thay cho ô Cơ hội: cả phòng cùng xem vòng quay dừng ở phần thưởng nào.'],
            ['fix', 'Wheel and jail moves now play in the right order on every screen: walk, spin, then fly. Tokens no longer walk the long way round to jail.', 'Vòng quay và vào tù giờ diễn ra đúng thứ tự trên mọi máy: đi, quay rồi bay. Quân cờ không còn đi bộ vòng quanh bàn để vào tù.'],
            ['up', 'Slower, easier-to-follow moves, and clearer Jail / Go to jail corners. Animation time no longer eats into your turn timer.', 'Quân cờ đi chậm, dễ theo dõi hơn; ô Nhà tù / Vào tù rõ ràng hơn. Thời gian hoạt ảnh không còn trừ vào đồng hồ lượt.'],
            ['fix', 'Much smoother on slower computers: the 3D board now draws less than half as many faces, pets rest while tokens move, and if a machine still struggles the park goes still by itself.', 'Mượt hơn nhiều trên máy yếu: bàn cờ 3D giờ chỉ vẽ chưa tới một nửa số mặt khối, thú cưng đứng yên khi quân cờ di chuyển, máy vẫn chậm thì công viên tự đứng yên.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-21',
          items: [
            ['new', 'A lively park: each player has a home that grows with their wealth (hut, house, villa, tower), plus cats, dogs, ducks and flowers.', 'Công viên sống động: mỗi người có một ngôi nhà lớn dần theo tài sản (lều, nhà, biệt thự, tòa tháp), cùng mèo, chó, vịt và hoa.'],
            ['new', 'Famous Vietnamese places in Vietnamese, world landmarks in English.', 'Địa danh nổi tiếng Việt Nam khi chơi tiếng Việt, địa danh thế giới khi chơi tiếng Anh.'],
            ['new', 'Sell a plot back to the bank for 70% of its price, and win the Park jackpot made of every tax and fine.', 'Bán đất cho ngân hàng lấy 70% giá, và trúng hũ tiền Công viên gom từ mọi tiền thuế, tiền phạt.'],
            ['new', 'Player names everywhere: over each character, in the turn bar, the news line and cards. Plots are easy to tap anywhere on the tile.', 'Tên người chơi hiện khắp nơi: trên đầu nhân vật, thanh lượt, dòng tin và thẻ. Bấm vào chỗ nào trên ô đất cũng được.'],
            ['new', 'After each roll a card suggests what you can do (buy, build, unmortgage, or raise cash when in debt); when there is nothing to do, the turn moves on by itself.', 'Sau mỗi lần tung, thẻ gợi ý những việc làm được (mua, xây, chuộc đất, hoặc gom tiền khi nợ); không còn gì để làm thì tự qua lượt.'],
            ['up', 'Rounder, easier-to-read font with full Vietnamese, a rainbow DICE TYCOON title, a flatter board and the player list moved off the board.', 'Font tròn dễ đọc, đủ dấu tiếng Việt, tên DICE TYCOON nhiều màu, bàn cờ ít nghiêng hơn và danh sách người chơi không còn che bàn.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-21',
          items: [
            ['new', 'First release: 2–4 players roll the dice around a 3D pixel city, buy plots, build houses and hotels, and bankrupt everyone else.', 'Phát hành bản đầu: 2–4 người tung xúc xắc đi quanh thành phố pixel 3D, mua đất, xây nhà, khách sạn và làm mọi người khác phá sản.'],
            ['new', 'Own a whole colour group for a Monopoly: double rent and the right to build. Mortgage plots when money runs short.', 'Sở hữu đủ cả khu màu để Độc quyền: tiền thuê gấp đôi và được xây nhà. Hết tiền thì cầm cố đất.'],
            ['new', 'Chance cards, jail, a time limit per turn and an optional game length chosen by the host.', 'Thẻ Cơ hội, nhà tù, giới hạn thời gian mỗi lượt và độ dài ván do chủ phòng chọn.'],
            ['new', 'Bouncy music and funny sounds: tokens hop tile by tile, houses pop up, coins fly.', 'Nhạc vui nhộn và âm thanh ngộ nghĩnh: quân cờ nhảy từng ô, nhà mọc lên, tiền bay.'],
            ['new', 'Blocky 3D characters with a Wardrobe: pick skin, hair, hats and outfits; unlock helmets, crowns, suits and gold jackets by playing.', 'Nhân vật khối 3D với Tủ đồ: chọn màu da, tóc, mũ, áo; mở khoá mũ thợ xây, vương miện, vest, áo vàng kim khi chơi.'],
            ['new', 'Real 3D dice that tumble and show every face.', 'Xúc xắc 3D thật, lăn lộn và hiện đủ các mặt.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-poker',
      name: 'Pixel Poker',
      log: [
        {
          v: '1.3',
          d: '2026-12-25',
          items: [
            ['up', 'Spades and clubs are easier to tell apart: both redrawn', 'Bích và chuồn dễ phân biệt hơn: vẽ lại cả hai'],
            ['up', 'Type the exact bet: tap the number next to the slider and enter any amount', 'Nhập thẳng số tiền cược: bấm vào con số cạnh thanh kéo rồi gõ'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-23',
          items: [
            ['fix', 'Scrollbars match the game instead of the browser\'s white ones', 'Thanh cuộn hợp màu game, không còn thanh trắng mặc định'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-22',
          items: [
            ['new', 'First release: Texas Hold\'em for 2–8 players on a pixel casino table. Everyone starts with 1000 chips; the last one with chips, or the richest when time is up, wins.', 'Phát hành bản đầu: Poker Texas Hold\'em cho 2–8 người trên bàn casino pixel. Mỗi người có 1000 chip; ai còn chip cuối cùng, hoặc giàu nhất khi hết giờ, sẽ thắng.'],
            ['new', 'Blinds go up over time. The host picks the time per turn, how fast blinds rise, the game length and one rebuy.', 'Mù tăng dần theo thời gian. Chủ phòng chọn thời gian mỗi lượt, tốc độ tăng mù, độ dài ván và có cho mua lại chip một lần hay không.'],
            ['new', 'Fold, check, call, raise with quick buttons (½ pot, ¾ pot, pot, all-in) or a slider. Side pots and split pots are worked out for you.', 'Bỏ bài, xem, theo, tố bằng nút nhanh (½ pot, ¾ pot, pot, tất tay) hoặc thanh kéo. Pot phụ và chia pot được tính tự động.'],
            ['new', 'Your cards are private. A hint shows the hand you have now; at showdown every hand is named.', 'Bài tẩy của bạn là bí mật. Gợi ý cho biết bạn đang có bộ gì; khi lật bài, bộ của mọi người đều được gọi tên.'],
            ['new', 'Achievements and hats, a rules page with every hand ranking, English and Vietnamese.', 'Thành tích và mũ, trang luật có đủ thứ tự các bộ bài, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-loto',
      name: 'Pixel Lô Tô',
      log: [
        {
          v: '1.5',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-22',
          items: [
            ['fix', 'New Vietnamese caller voice: every number, rhyme and lục bát couplet re-recorded in one natural voice, with the right tones.', 'Giọng rao tiếng Việt mới: đọc lại toàn bộ số, câu vè và thơ lục bát bằng một giọng người tự nhiên, đúng dấu.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-22',
          items: [
            ['fix', 'The caller\'s voice no longer goes quiet now and then: it keeps reading when the app is minimized, works more reliably on phones, and asks for one tap if the browser blocks sound.', 'Giọng rao không còn lúc đọc lúc không: vẫn đọc khi thu nhỏ app, chạy ổn hơn trên điện thoại, và nhắc chạm một lần nếu trình duyệt chặn âm thanh.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-22',
          items: [
            ['new', 'New Tết look: red and gold, lanterns, firecrackers, apricot and peach blossoms. Marks are gold coins and a win rains lucky red envelopes.', 'Giao diện Tết mới: đỏ vàng, đèn lồng, dây pháo, cành mai cành đào. Đánh dấu bằng đồng xu vàng, thắng ván thì mưa lì xì.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-22',
          items: [
            ['new', 'At 8s or by hand, the Vietnamese caller says a funny rhyme or a lục bát couplet for each number. 8s is now the default speed.', 'Ở tốc độ 8s hoặc hô tay, người rao đọc câu vè vui hoặc thơ lục bát cho từng số. Tốc độ mặc định giờ là 8s.'],
            ['new', 'A ball cage spins and drops out each number.', 'Lồng cầu quay rồi rơi ra từng số.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-22',
          items: [
            ['new', 'First release: Vietnamese lô tô (bingo) for any number of players under the fair lights. Get 5 numbers in a row on your ticket and shout KINH!', 'Phát hành bản đầu: lô tô hội chợ cho bao nhiêu người cũng được. Đủ 5 số trên một hàng thì hô KINH!'],
            ['new', 'Real 9-row tickets, 1 to 3 per player. Tap called numbers to put a red bean on them, or turn on auto-mark.', 'Tờ lô tô 9 hàng như thật, mỗi người 1–3 tờ. Chạm vào số vừa hô để đặt hạt đậu đỏ, hoặc bật tự dò.'],
            ['new', 'A caller reads every number aloud in English or Vietnamese, with a board of all 90 numbers.', 'Người rao đọc to từng số bằng tiếng Việt hoặc tiếng Anh, kèm bảng đủ 90 số.'],
            ['new', 'Rows waiting on one number light up, and everyone sees who is WAITING. Each KINH is checked against the called numbers and earns a ★.', 'Hàng chỉ còn thiếu 1 số sẽ sáng lên, mọi người thấy ai đang CHỜ. Mỗi lần KINH được dò với các số đã hô và được 1 ★.'],
            ['new', 'The host picks the call speed (3, 5, 8 seconds or by hand) and can pause. Achievements and hats, English and Vietnamese.', 'Chủ phòng chọn tốc độ hô (3, 5, 8 giây hoặc hô tay) và tạm dừng được. Có thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'o-an-quan',
      name: 'Ô Ăn Quan',
      log: [
        {
          v: '1.1',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up for the whole room, with your name.', 'Thả cảm xúc: bấm 😊 ở góc màn hình rồi chọn emoji, emoji bay lên cho cả phòng thấy kèm tên bạn.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-22',
          items: [
            ['new', 'First release: Ô ăn quan, the Vietnamese pebble game for two. Sow the seeds around the board, catch the square after an empty one and go for the big Quan stones.', 'Phát hành bản đầu: Ô ăn quan, trò chơi dân gian cho 2 người. Rải dân quanh bàn, ăn ô sau ô trống và săn hai viên Quan.'],
            ['new', 'Chain catches, the Quan non rule, putting seeds back on an empty row and borrowing from the other player, all worked out for you.', 'Ăn dây, luật Quan non, rải lại khi hết dân và vay quân đều được tính tự động.'],
            ['new', 'Every screen plays the same sowing animation, seed by seed, with a play-by-play of each move.', 'Mọi người cùng xem bàn tay rải từng viên, kèm diễn biến của từng nước đi.'],
            ['new', 'Winner stays at the table and the next player in the queue sits down; everyone else watches. Alone? Play the bot (Easy, Medium, Hard).', 'Người thắng ở lại bàn, người kế trong hàng chờ vào chơi, những người khác xem. Một mình thì đấu máy (Dễ, Vừa, Khó).'],
            ['new', 'The host picks the value of a Quan, Quan non on or off and the time per turn. Achievements and hats, English and Vietnamese.', 'Chủ phòng chọn giá Quan, bật tắt Quan non và thời gian mỗi lượt. Có thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'pixel-fishing',
      name: 'Pixel Fishing',
      log: [
        {
          v: '2.31',
          d: '2026-12-26',
          items: [
            ['new', '🗺 Eight new maps: the Swiss Alps, Venice, Paris, Santorini, New York, Sydney, the Taj Mahal and Iceland. Each has 20 fish, two legends and its own monster: 160 new species in all. The 12 older maps gain four more each, including a new legend.', '🗺 Tám map mới: Dãy Alps Thụy Sĩ, Venice, Paris, Santorini, New York, Sydney, Đền Taj Mahal và Iceland. Mỗi map 20 loài cá, 2 huyền thoại và thủy quái riêng: tổng cộng 160 loài mới. 12 map cũ mỗi map thêm 4 loài, có 1 huyền thoại mới.'],
            ['up', 'Fish and monsters are redrawn after the real animals: outline, mouth, fins, tail, barbels and markings, so each species can be told apart at a glance.', 'Vẽ lại cá và thủy quái theo đúng đặc điểm con vật thật: dáng thân, miệng, vây, đuôi, râu và hoa văn, nhìn là phân biệt được từng loài.'],
            ['new', '🧬 Weather mutants: while a weather lasts, some bites are mutants painted in its colours (🌈 Rainbow, ⚡ Thunder, ❄️ Frost, 🌌 Aurora, 🌠 Comet, 👻 Ghost, 🌸 Blossom, 🏮 Glowing, 🏜️ Golden) and worth 2.5 to 5 times more. Legends and monsters are worth at most double.', '🧬 Cá đột biến theo thời tiết: lúc trời đang ở thời tiết đó, cá cắn câu có thể là cá đột biến mang màu của thời tiết (🌈 Cầu Vồng, ⚡ Sấm Sét, ❄️ Băng Giá, 🌌 Cực Quang, 🌠 Sao Băng, 👻 Ma Sương, 🌸 Hoa Xuân, 🏮 Dạ Quang, 🏜️ Cát Vàng), giá gấp 2,5 đến 5 lần. Huyền thoại và thủy quái tối đa gấp đôi.'],
            ['up', '⚔ A monster gives back 15% of its health whenever someone on its line loses it, so a fight asks for a steady hand and help from the room.', '⚔ Thủy quái hồi 15% máu mỗi lần có người đang giữ dây bị đứt, nên phải giữ vững tay và rủ cả phòng cùng kéo.'],
            ['fix', 'Luxury rods hit at full strength, as intended: the Jade, Diamond and Dragon King Rods were capped at the same damage as cheaper rods.', 'Cần cao cấp đánh đúng sức mạnh: trước đây Cần Ngọc Bích, Kim Cương và Long Vương bị giới hạn sát thương ngang cần rẻ hơn.'],
            ['up', '🪙 The Jade, Diamond and Dragon King Rods also pay 25%, 50% and 100% more coins for every fish.', '🪙 Cần Ngọc Bích, Kim Cương và Long Vương trả thêm 25%, 50% và 100% xu cho mỗi con cá.'],
            ['new', '🥖 Baguette Crumbs: a new bait that draws in rarer fish on the world tour maps.', '🥖 Vụn Bánh Mì: mồi mới giúp ra cá hiếm nhiều hơn ở các map du lịch thế giới.'],
            ['new', '📖 The Fish Book is rebuilt for 20 maps: map pictures, an All maps page, All / Caught / Missing filters, why a fish is missing and what can bite right now, a Mutants page, and pictures drawn whole at screen sharpness. The map picker groups the maps and works with the keyboard.', '📖 Sổ cá làm lại cho 20 map: ảnh từng map, trang Tất cả map, lọc Tất cả / Đã câu / Còn thiếu, xem vì sao cá chưa ra và giờ con gì đang cắn câu, trang Đột biến, hình cá vẽ trọn vẹn và sắc nét. Bảng chọn map chia nhóm, dùng được bằng bàn phím.'],
            ['new', '🏆 17 new achievements: world tour species, map collections up to 20, different legends and monsters, weather mutants, and a mutant legend or monster.', '🏆 17 thành tích mới: loài ở map du lịch, bộ sưu tập đến 20 map, các loại huyền thoại và thủy quái khác nhau, đột biến thời tiết và huyền thoại/quái vật đột biến.'],
          ],
        },
        {
          v: '2.30',
          d: '2026-12-25',
          items: [
            ['new', '💇 Hair! Eighteen hairdos in the shop, and nobody starts out bald.', '💇 Có tóc rồi! 18 kiểu tóc trong cửa hàng, và không ai còn bị trọc nữa.'],
          ],
        },
        {
          v: '2.29',
          d: '2026-12-25',
          items: [
            ['up', 'A roomier dock, and falling asleep on it is a little stranger now.', 'Bến gỗ rộng hơn, và ngủ quên trên đó giờ hơi lạ một chút.'],
            ['new', '👑 New royal treasures in the shop.', '👑 Cửa hàng có thêm báu vật hoàng gia.'],
          ],
        },
        {
          v: '2.28',
          d: '2026-12-25',
          items: [
            ['new', 'The game music can go quiet while a video plays, and comes back by itself.', 'Nhạc game có thể tự tắt khi video đang phát và tự bật lại khi dừng.'],
            ['new', '📺 Studio: watch YouTube together while you fish. Anyone can add the next video, the room owner runs the queue.', '📺 Studio: cả phòng xem YouTube cùng nhau trong lúc câu cá. Ai cũng thêm được video kế tiếp, chủ phòng điều khiển hàng chờ.'],
          ],
        },
        {
          v: '2.27',
          d: '2026-12-25',
          items: [
            ['up', 'A new, friendlier font that is easier to read in Vietnamese.', 'Font chữ mới thân thiện hơn, đọc tiếng Việt dễ hơn.'],
            ['up', 'A calmer side panel: coins and main buttons first, big numbers shortened (9.99B), nothing overlaps any more.', 'Bảng bên gọn và dễ nhìn hơn: xu và nút chính ở trên cùng, số lớn viết gọn (9,99 tỷ), không còn chồng chữ.'],
            ['new', 'The lake now fills your whole window: the wider it is, the more water and scenery you see. Tablets and tall phones use the full screen too.', 'Hồ giờ trải kín cửa sổ: kéo càng rộng càng thấy nhiều nước và cảnh hơn. Máy tính bảng và điện thoại màn dài cũng dùng hết màn hình.'],
          ],
        },
        {
          v: '2.26',
          d: '2026-12-25',
          items: [
            ['new', 'New achievement: sleep 4 hours in a row in a room and earn the title Sleep God.', 'Thành tựu mới: ngủ liên tục 4 tiếng trong phòng để nhận danh hiệu Thánh Ngủ.'],
          ],
        },
        {
          v: '2.25',
          d: '2026-12-25',
          items: [
            ['new', 'The longer you are away, the deeper your angler sleeps: nodding off, a mat, a quilt, fish dreams, a cat for company, a tent... and after an hour, see who is using your rod.', 'Rời màn hình càng lâu ngủ càng sâu: gật gù, trải bạt, đắp chăn, mơ thấy cá, mèo tới ngủ cùng, dựng lều... và sau 1 tiếng, xem ai đang dùng cần của bạn.'],
          ],
        },
        {
          v: '2.24',
          d: '2026-12-25',
          items: [
            ['new', 'Stand still for a minute and your angler rolls out a mat and falls asleep, zZz floating up. The whole room sees it. Tap or press any key to wake up.', 'Đứng im 1 phút là nhân vật trải bạt ra ngủ, zZz bay lên. Cả phòng đều thấy. Chạm hoặc bấm phím bất kỳ để thức dậy.'],
          ],
        },
        {
          v: '2.23',
          d: '2026-12-25',
          items: [
            ['up', 'The Giant Anaconda of the Amazon has a new, gentle look: a soft plush friend with a flower and a heart on its tail. No more fangs or scales.', 'Trăn Nước Khổng Lồ ở Amazon có hình mới dễ thương: thú bông mềm mại, cài hoa, đuôi trái tim. Không còn nanh và vảy đáng sợ.'],
          ],
        },
        {
          v: '2.22',
          d: '2026-12-25',
          items: [
            ['new', '59 achievements for fish caught, species, collections, weight, rare fish, monsters and your habits. Each one pays coins. Tap 🏆 next to your coins. What you caught before counts too.', '59 thành tựu theo số cá, loài cá, bộ sưu tập, cân nặng, cá hiếm, quái vật và thói quen câu. Mỗi cái thưởng xu. Bấm 🏆 cạnh số xu để xem. Cá đã câu trước đây cũng được tính.'],
            ['new', 'Titles: every achievement you claim gives one. Pick the one you like and it shows over your head for the whole room.', 'Danh hiệu: mỗi thành tựu đã nhận cho bạn một danh hiệu. Chọn cái bạn thích để hiện trên đầu cho cả phòng thấy.'],
            ['new', '70 new species, 5 to 7 on every map: Banh Mi Fish, Conical Hat Fish, Toucan Fish, Daruma Fish, Bastet Cat Fish, Flying Saucer Fish, Little Sun Fish and many more. A collection you already completed stays completed.', '70 loài cá mới, mỗi map thêm 5 đến 7 loài: Cá Bánh Mì, Cá Nón Lá, Cá Toucan, Cá Daruma, Cá Mèo Bastet, Cá Đĩa Bay, Cá Mặt Trời và nhiều loài khác. Bộ sưu tập đã xong vẫn giữ nguyên.'],
          ],
        },
        {
          v: '2.21',
          d: '2026-12-25',
          items: [
            ['new', 'New map: Loch Ness. 16 species under a ruined Highland castle, from the Highland Cow Fish to the Kelpie and the Selkie. Nessie dives and drags your marker down with her.', 'Bản đồ mới: Hồ Loch Ness. 16 loài bên lâu đài đổ nát ở Scotland, từ Cá Bò Cao Nguyên tới Ngựa Nước Kelpie và Hải Cẩu Tiên Selkie. Nessie lặn sâu và kéo tụt vạch của bạn.'],
            ['new', 'New map: the Milky Way. 16 species in a river of stars: little planets, a Rocket Fish, the twin fish of Pisces, and a black hole that swallows stars. Watch for stardust.', 'Bản đồ mới: Sông Ngân Hà. 16 loài trên dòng sông sao: các hành tinh tí hon, Cá Tên Lửa, Song Ngư và Hố Đen Nuốt Sao. Nhớ canh lúc mưa bụi sao.'],
            ['new', 'Star Candy bait: more rare fish at Loch Ness and on the Milky Way.', 'Mồi Kẹo Sao: dễ ra cá hiếm hơn ở Loch Ness và Sông Ngân Hà.'],
            ['up', 'Legendary fish and monsters now swim: bodies bend, tails sweep, tentacles wave, in the water, on the hook and on the catch card.', 'Cá huyền thoại và quái vật giờ biết bơi: uốn thân, vẫy đuôi, đung đưa xúc tu, cả dưới nước, trên dây câu lẫn trên thẻ cá.'],
            ['up', 'The scaliest beasts, above all the Giant Anaconda, load faster.', 'Các con nhiều vảy, nhất là Trăn Nước Khổng Lồ, hiện ra nhanh hơn.'],
          ],
        },
        {
          v: '2.20',
          d: '2026-12-25',
          items: [
            ['new', 'New map: Spring Flower Wharf, a Tet flower market on the river. 17 species, from the Banh Chung Fish to the Nian, a beast whose roar jerks every line.', 'Bản đồ mới: Bến Hoa Xuân, chợ hoa Tết ven sông. 17 loài, từ Cá Bánh Chưng tới Niên Thú với tiếng gầm giật mọi dây câu.'],
            ['new', 'New map: the Nile. 16 species among pyramids and sandstorms, a Pharaoh, a mummy, and Sobek the Crocodile God with his death roll.', 'Bản đồ mới: Sông Nin. 16 loài giữa kim tự tháp và bão cát, có Cá Pharaoh, Cá Xác Ướp và Thần Cá Sấu Sobek với cú lăn tử thần.'],
            ['new', 'Cute newcomers on every older map: axolotl, dumbo octopus, boba fish, sushi fish, mochi fish and more.', 'Thêm cá dễ thương cho mọi bản đồ cũ: axolotl, bạch tuộc Dumbo, cá trà sữa, cá sushi, cá mochi và nhiều bạn khác.'],
            ['new', 'Lunar New Year season (from 16 January): red lanterns and potted blossom along the piers, lucky envelopes on the line, fireworks, Sticky Rice bait and the God of Wealth Fish.', 'Mùa Tết (từ 16/1): đèn lồng, chậu mai đào trên các bến câu, câu được bao lì xì, pháo hoa, mồi Bánh Chưng và Cá Thần Tài.'],
            ['up', 'Nearly every legendary fish and monster is redrawn, each with its own shape: a lantern koi, a full-moon fish, a monster carrying the covered bridge on its back. Sharks and the dolphin too.', 'Vẽ lại gần như toàn bộ cá huyền thoại và quái vật, mỗi con một dáng riêng: cá chép đèn lồng, cá trăng tròn, thủy quái cõng cả Chùa Cầu. Cá mập và cá heo cũng được vẽ lại.'],
            ['fix', 'Trees, houses and cliffs are now mirrored right at the shoreline on every map.', 'Cây cối, nhà cửa, núi đá giờ soi bóng ngay sát bờ nước ở mọi bản đồ.'],
            ['fix', 'A legendary fish gets its strength back when someone lets go of it, so a last-second cast can no longer land a worn-out fish at once.', 'Cá huyền thoại hồi lại sức khi có người tuột dây, nên quăng cần vào giây cuối không còn câu được ngay con cá đã đuối sức.'],
          ],
        },
        {
          v: '2.19',
          d: '2026-12-25',
          items: [
            ['fix', 'On a tall, narrow screen, Just caught now shows the newest catch.', 'Trên màn hình dọc, mục Vừa câu được giờ hiện đúng con mới nhất.'],
            ['new', 'Show off a fish: tap 📣 on the catch card, or on any fish in your Fish Book, and the whole room sees it.', 'Khoe cá: bấm 📣 trên thẻ cá vừa câu hoặc trên cá bất kỳ trong Sổ cá, cả phòng đều thấy.'],
            ['new', 'The side panel shows how many fish you have caught, with a Show off button: the room sees your total by rarity.', 'Bảng bên hiện tổng số cá bạn đã câu, kèm nút Khoe: cả phòng thấy tổng số cá theo độ hiếm.'],
          ],
        },
        {
          v: '2.18',
          d: '2026-12-23',
          items: [
            ['new', 'Keyboard shortcut: B switches bait (Shift+B goes back); all keys listed in How to play', 'Phím tắt: B đổi mồi (Shift+B lùi lại); danh sách phím có trong Cách chơi'],
          ],
        },
        {
          v: '2.17',
          d: '2026-12-23',
          items: [
            ['fix', 'Shop no longer spills off narrow screens; the feedback-gift button now shows a countdown', 'Cửa hàng không còn tràn ra ngoài khung hẹp; nút quà góp ý hiển thị đồng hồ đếm ngược'],
          ],
        },
        {
          v: '2.16',
          d: '2026-12-23',
          items: [
            ['new', 'Feedback gifts: after 30 minutes of play, send feedback to unlock a gift item (Graduation Cap, Postman Jacket, Letter Float, Ink Line, Carrier Pigeon, Mailbox)', 'Quà góp ý: chơi đủ 30 phút rồi gửi góp ý để mở khoá 1 món quà (Mũ Tốt Nghiệp, Áo Bưu Tá, Phao Phong Thư, Dây Mực Tím, Bồ Câu Đưa Thư, Hộp Thư Góp Ý)'],
          ],
        },
        {
          v: '2.15',
          d: '2026-12-22',
          items: [
            ['fix', 'Reeling works again: letting go gives line and brings the marker back to the green (it ran straight to a snap since v2.12)', 'Kéo cá hoạt động lại: thả tay là nhả dây, vạch quay về vùng xanh (từ v2.12 vạch chạy thẳng tới đứt dây)'],
          ],
        },
        {
          v: '2.14',
          d: '2026-12-22',
          items: [
            ['up', 'Luxury items glitter and wear a 💎 badge in the shop; big prices show thousands separators', 'Đồ luxury lấp lánh và có huy hiệu 💎 trong shop; giá lớn có dấu phân cách hàng nghìn'],
            ['new', '18 luxury style items (10,000–80,000 coins): Royal Crown, Ermine Cloak, Diamond Suit, Diamond Float and Line, Phoenix, White Tiger, Golden Throne…', '18 món trang trí luxury (10.000–80.000 xu): Vương Miện Hoàng Gia, Áo Choàng Hoàng Gia, Vest Kim Cương, phao và dây Kim Cương, Phượng Hoàng Lửa, Hổ Trắng, Ngai Vàng…'],
            ['new', 'Luxury rods: Jade (50,000), Diamond (250,000) and Dragon King (1,000,000), the strongest rods with their own shine, sparkle and embers', 'Cần câu luxury: Ngọc Bích (50.000), Kim Cương (250.000), Long Vương (1.000.000) – mạnh nhất, có hiệu ứng lấp lánh, tia lửa'],
          ],
        },
        {
          v: '2.13',
          d: '2026-12-22',
          items: [
            ['fix', 'Map picker is now a grid of tiles and scrolls on short screens, so every map can be reached', 'Bảng chọn map giờ là lưới ô vuông và cuộn được trên màn hình thấp, chọn được mọi map'],
          ],
        },
        {
          v: '2.12',
          d: '2026-12-22',
          items: [
            ['new', 'New weather: cherry blossoms drifting over Mount Fuji', 'Thời tiết mới: hoa anh đào rơi ở núi Phú Sĩ'],
            ['new', 'Two monsters with new skills: the Giant Anaconda coils your line, the Onamazu swaps hold and release', '2 quái vật với kỹ năng mới: Trăn Nước Khổng Lồ siết dây, Cá Nheo Thần Namazu đảo ngược giữ/thả'],
            ['new', '31 new fish: piranha, discus, arapaima, pink river dolphin, ayu, cherry salmon, golden koi, giant itou and more', '31 loài cá mới: piranha, cá dĩa, cá hải tượng, cá heo hồng, cá ayu, cá hồi anh đào, koi hoàng kim, cá hồi itou khổng lồ…'],
            ['new', 'Two world maps: the Amazon River (jungle, giant water lilies) and Mount Fuji (snowy peak, red torii, cherry blossoms)', 'Thêm 2 map thế giới: Sông Amazon (rừng rậm, súng nia khổng lồ) và Núi Phú Sĩ (đỉnh tuyết, cổng torii đỏ, hoa anh đào)'],
          ],
        },
        {
          v: '2.11',
          d: '2026-12-22',
          items: [
            ['new', '28 more style items: bunny ears, a straw sun hat, a scooter helmet, a dragon hood, a fan jersey, a tuxedo, a rainbow coat, UFO and crown floats, ocean, frost, lightning and galaxy lines, a crab, a piglet, a parrot, a baby dragon, drip coffee that steams, a kite, a tent and more', 'Thêm 28 món trang trí: tai thỏ, mũ cói, mũ bảo hiểm, mũ rồng, áo cổ động viên, áo vest, áo cầu vồng, phao đĩa bay, phao vương miện, dây sóng biển, băng giá, tia điện, ngân hà, cua con, heo con, vẹt, rồng con, cà phê phin bốc khói, con diều, lều cắm trại và nhiều món khác'],
          ],
        },
        {
          v: '2.10',
          d: '2026-12-22',
          items: [
            ['up', 'Style floats come alive: the star and moon floats glow with sparkles circling them, the heart beats and lets out little hearts, the duck and goldfish sway with bubbles, the lantern float flickers and lights up the water, and more', 'Phao trang trí sống động hơn: phao sao và trăng phát sáng có sao bay quanh, phao tim đập và thả tim bay lên, vịt và cá vàng lắc lư nhả bong bóng, phao hoa đăng lửa chập chờn soi sáng mặt nước, và nhiều hơn nữa'],
          ],
        },
        {
          v: '2.9',
          d: '2026-12-22',
          items: [
            ['fix', 'Style lines now look different in play: Blossom, Jade, Twilight and Fire lines were drawn plain white; every line now has its own colour and moving effect (petals, jade beads, twinkling stars, embers, a glint)', 'Dây câu trang trí giờ hiện đúng khi câu: dây Hoa Đào, Ngọc Bích, Hoàng Hôn và Lửa từng bị vẽ thành dây trắng; mỗi dây giờ có màu và hiệu ứng động riêng (cánh hoa, hạt ngọc, sao lấp lánh, tàn lửa, vệt sáng chạy)'],
          ],
        },
        {
          v: '2.8',
          d: '2026-12-22',
          items: [
            ['new', 'Music that fits the moment: a sunny tune by day, a dreamy one at night, a quiet one in the rain, and every monster has its own battle theme', 'Nhạc theo khung cảnh: ban ngày vui tươi, ban đêm êm dịu, trời mưa trầm lắng, và mỗi quái vật có nhạc chiến đấu riêng'],
          ],
        },
        {
          v: '2.7',
          d: '2026-12-22',
          items: [
            ['new', '28 new style items: conical hat, frog hat, pirate hat, ao dai, ao ba ba, lotus and lantern floats, a duckling, an otter, a water buffalo calf, an apricot blossom tree, Hoi An lanterns and more', '28 món trang trí mới: nón lá, mũ ếch, mũ hải tặc, áo dài, áo bà ba, phao hoa sen, phao hoa đăng, vịt con, rái cá, nghé con, cây mai, đèn lồng Hội An và nhiều món khác'],
            ['new', 'New weather in Hoi An: lantern-festival nights, with paper lanterns drifting down the river', 'Thời tiết mới ở Hội An: đêm hoa đăng, đèn giấy trôi trên sông'],
            ['new', 'New map: Hoi An - the old town by the Hoai river with yellow houses, the covered bridge and lantern strings; 17 new fish, two legends and the Cu, a monster that shakes the river bed', 'Map mới: Hội An - phố cổ bên sông Hoài với nhà vàng, Chùa Cầu và dây đèn lồng; 17 loài cá mới, 2 huyền thoại và quái vật Cù làm rung chuyển lòng sông'],
          ],
        },
        {
          v: '2.6',
          d: '2026-12-22',
          items: [
            ['new', 'The monster goes to whoever deals the most damage and is still on the line; everyone who dealt 10% or more gets coins for their share and a \'taken down together\' mark in the book', 'Quái vật thuộc về người gây sát thương nhiều nhất mà còn giữ dây; ai gây từ 10% trở lên được chia xu theo phần đóng góp và ghi \'đã cùng hạ\' trong sách'],
            ['new', 'Monsters: a room boss surfaces every 10-15 min on each map (Frost Wyrm, Kraken, Flood Dragon, River Serpent, Megalodon), each with its own move: freezing your line, ink, waves, a whirlpool, a bite', 'Quái vật: mỗi map có 1 boss cả phòng nổi lên mỗi 10-15 phút (Thủy Quái Băng, Kraken, Giao Long, Thuồng Luồng, Cá Mập Cổ Đại), mỗi con có chiêu riêng: đóng băng dây, phun mực, sóng dữ, xoáy nước, cắn'],
          ],
        },
        {
          v: '2.5',
          d: '2026-12-22',
          items: [
            ['new', 'Records: every species in the Fish Book keeps its record (the heaviest anyone landed in your rooms, with their name), plus your lightest and first catch. A new Records page shows your heaviest and most valuable catches, totals and the best on each map. Room records are now kept per map. The catch card tells you when a bait at its best helped.', 'Kỷ lục: mỗi loài trong Sổ cá lưu kỷ lục riêng (con nặng nhất từng câu trong phòng bạn chơi, kèm tên người câu), cùng con nhẹ nhất và ngày câu được lần đầu của bạn. Trang Kỷ lục mới: con nặng nhất, đắt nhất, tổng số cá, xu và con nặng nhất mỗi map. Kỷ lục phòng giờ tách theo từng map. Thẻ cá báo khi mồi ⚡ giúp câu được con đó.'],
          ],
        },
        {
          v: '2.4',
          d: '2026-12-22',
          items: [
            ['up', 'Baits now really matter: each has its own job (faster bites, no junk, heavier fish, fish that tire sooner) and a ⚡ shows when your bait is at its best. New: Rice-bran Mix for the lake and the Mekong, Squid Strip for the sea. A bait at its best halves the common fish and nearly doubles the epic ones.', 'Mồi câu giờ thật sự có tác dụng: mỗi loại một vai (cắn nhanh, không vướng rác, cá nặng hơn, cá mau đuối) và hiện ⚡ khi mồi đang phát huy. Mới: Thính Cám cho Hồ Tuyết và miền Tây, Mồi Mực cho biển. Mồi đúng chỗ giảm nửa cá thường, cá sử thi gần gấp đôi.'],
          ],
        },
        {
          v: '2.3',
          d: '2026-12-22',
          items: [
            ['new', 'Two new Vietnamese maps: the Mekong Floating Market and Phu Quoc, with their own fish (squid included). 9 new legendary fish, and legends now surface about twice as often. New weather: rainbows, fireflies and wind. Catch every fish of a map for a collection bonus. Every rod has its own look, with a reel, guides and grip.', 'Thêm 2 map Việt Nam: Chợ Nổi Miền Tây và Phú Quốc, mỗi nơi có cá riêng (cả mực). Thêm 9 cá huyền thoại, cá huyền thoại xuất hiện dày gấp khoảng đôi. Thời tiết mới: cầu vồng, đom đóm, gió lộng. Câu đủ bộ cá một map được thưởng bộ sưu tập. Mỗi cần câu có dáng riêng, có máy câu, khoen và tay cầm.'],
          ],
        },
        {
          v: '2.2',
          d: '2026-12-22',
          items: [
            ['up', 'Whales look like whales now: blunt head, long flippers, raised flukes and a spout when they surface. Whale legends are much bigger in the water, and the Whale Lord is scarred, barnacled and stern.', 'Cá voi giờ ra dáng cá voi: đầu tù, vây ngực dài, đuôi vểnh và phun nước khi nổi lên. Cá voi huyền thoại to hơn hẳn dưới nước, Cá Ông có sẹo, hà bám và ánh mắt dữ.'],
          ],
        },
        {
          v: '2.1',
          d: '2026-12-22',
          items: [
            ['up', 'Fish now fight by what they are worth: a pricier fish (rarer or heavier) is always harder to reel, and epic fish really need a better rod. Monster fish get their own warning while you reel.', 'Độ khó của cá giờ theo giá trị: cá càng đắt (hiếm hơn hoặc nặng hơn) càng khó kéo, cá sử thi thật sự cần cần câu tốt. Cá khủng có cảnh báo riêng khi đang kéo.'],
          ],
        },
        {
          v: '2.0',
          d: '2026-12-22',
          items: [
            ['fix', 'If someone in the room runs a newer version, you get a note to reopen the app (an old cached copy could still break when new players joined). Updates now reach every player at once.', 'Nếu trong phòng có người dùng bản mới hơn, game nhắc bạn mở lại app (bản cũ còn trong bộ nhớ đệm có thể vẫn lỗi khi có người mới vào). Bản cập nhật giờ đến mọi người cùng lúc.'],
          ],
        },
        {
          v: '1.9',
          d: '2026-12-22',
          items: [
            ['fix', 'Fixed players, the float and the reeling bar not showing in some Free4Talk rooms (a colour picked from your user id could come out empty and stop the drawing). Phones: reactions no longer cover the Fish Book button.', 'Sửa lỗi không hiện người chơi, phao và thanh kéo cá ở một số phòng Free4Talk (màu áo chọn theo id người dùng có thể bị rỗng làm dừng cả phần vẽ). Điện thoại: nút cảm xúc không còn che nút Sổ cá.'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-22',
          items: [
            ['up', 'Reeling comes alive: you lean back as you pull, the rod bows with the line, the reel handle spins, the line hums red when it is about to snap, and the fish slaps its tail, leaves a wake and leaps out of the water on every surge. The whole room sees it.', 'Kéo cá sinh động hơn: người ngả ra sau khi kéo, cần cong theo độ căng của dây, tay quay guồng, dây rung đỏ khi sắp đứt, cá quẫy đuôi, rẽ sóng và vọt khỏi mặt nước mỗi lần giật mạnh. Cả phòng đều thấy.'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-22',
          items: [
            ['new', 'Reactions: tap 😊 in the corner and pick an emoji; it pops up over your name tag on the dock for the whole room.', 'Thả cảm xúc: bấm 😊 ở góc rồi chọn emoji, emoji bay lên trên bảng tên của bạn ở bến cho cả phòng thấy.'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-22',
          items: [
            ['up', 'Casting looks alive: you lean back and draw the rod further as the power builds, then whip it forward; the float spins out on a high arc and lands with a splash that everyone sees.', 'Quăng cần sinh động hơn: ngả người kéo cần ra sau theo lực, rồi vung mạnh về trước; phao xoay tròn bay vòng cung cao và rơi xuống tóe nước, cả phòng đều thấy.'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-22',
          items: [
            ['new', 'New map: Ha Long Bay. Limestone islands rise out of jade water, junk boats with brown sails drift past, and a basket boat is tied to the pier.', 'Map mới: Vịnh Hạ Long. Đảo đá vôi nhô lên giữa làn nước xanh ngọc, thuyền buồm nâu trôi ngang, thúng chai buộc bên cầu tàu.'],
            ['new', '20 Ha Long fish (92 in all): needlefish, goatfish, silver pomfret, threadfin, cobia, tiger grouper, tiger puffer, giant grouper and more. Two new legends: the Ha Long Dragon and the Whale Lord.', 'Thêm 20 loài cá Hạ Long (tổng 92): cá kìm, cá phèn, cá chim trắng, cá nhụ, cá giò, cá song vằn, cá nóc hoa, cá song vua… và 2 huyền thoại mới: Rồng Hạ Long và Cá Ông.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-22',
          items: [
            ['new', 'New map: Coral Bay, a sunny beach with palm trees, a lighthouse and a wooden pier. Tap the map button at the top to move the whole room there and back.', 'Map mới: Vịnh San Hô, bãi biển nắng với hàng dừa, ngọn hải đăng và cầu tàu gỗ. Bấm nút map ở trên cùng để chuyển cả phòng qua lại.'],
            ['new', '23 sea creatures (72 in all): clownfish, blue tang, tuna, lionfish, parrotfish, moray eel, dolphin, great white shark, sailfish, manta ray and more, with three new legends: the Blue Whale, the Storm Orca and the Pearl Sea Dragon.', 'Thêm 23 loài sinh vật biển (tổng 72): cá hề, cá đuôi gai xanh, cá ngừ, cá mao tiên, cá vẹt, cá lịch, cá heo, cá mập trắng, cá cờ, cá đuối manta…, cùng 3 huyền thoại mới: Cá Voi Xanh, Cá Voi Sát Thủ Bão và Thủy Long Ngọc Trai.'],
            ['new', 'The Fish Book has a page for each map.', 'Sổ cá chia trang riêng cho từng map.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-22',
          items: [
            ['up', 'Reeling is back to the original tension bar: hold to pull, let go to give line, and keep the white marker in the green until the fish tires.', 'Quay lại cách kéo cá ban đầu: giữ chuột để kéo, thả ra để nhả dây, giữ vạch trắng trong vùng xanh cho tới khi cá đuối sức.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-22',
          items: [
            ['up', 'Reeling is now a timing game: a needle sweeps an arc, tap when it is in the green (gold middle counts double). Fill the dots to land the fish; three misses and the line snaps. No more holding the mouse.', 'Kéo cá giờ là bấm đúng nhịp: kim chạy qua lại trên vòng cung, bấm khi kim nằm trong vùng xanh (giữa màu vàng tính gấp đôi). Bấm đủ chấm là câu được, trượt 3 lần là đứt dây. Không cần giữ chuột nữa.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-22',
          items: [
            ['up', 'New way to reel: the fish darts up and down a column. Hold to lift the green box, keep the fish inside it and the catch bar fills. Much easier to learn.', 'Cách kéo cá mới: con cá chạy lên xuống trong một cột, giữ chuột để nâng ô xanh, giữ cá nằm trong ô là thanh câu đầy dần. Dễ làm quen hơn nhiều.'],
            ['new', 'New weather: fog, northern lights and falling stars, and brighter full-moon nights.', 'Thời tiết mới: sương mù, cực quang, mưa sao băng, và đêm trăng tròn sáng hơn.'],
            ['new', '17 new fish (49 in all), including two legends: the Aurora Leviathan and the Mist Spirit Koi.', 'Thêm 17 loài cá (tổng 49), có 2 cá huyền thoại mới: Thần Ngư Cực Quang và Hồn Ngư Sương Mù.'],
            ['new', 'Style shop: hats, coats, floats, fishing lines, pets that sit beside you and decor for your spot on the dock. Everyone in the room sees them.', 'Cửa hàng trang trí: mũ, áo, phao, dây câu, thú cưng ngồi cạnh bạn và đồ đặt trên bến. Cả phòng đều thấy.'],
            ['new', 'Your catch now leaps out of the water with a splash, and everyone sees a bar above each player who is reeling.', 'Cá câu được giờ vọt lên khỏi mặt nước kèm bọt nước, và mọi người thấy thanh tiến độ trên đầu người đang kéo cá.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-22',
          items: [
            ['new', 'First release: the whole room fishes from one snowy dock, each at their own pace. Hold to aim, let go to cast, strike when the float goes under, then reel without snapping the line.', 'Phát hành bản đầu: cả phòng câu chung một bến tuyết, mỗi người theo nhịp riêng. Giữ để ngắm, thả để quăng, phao chìm thì giật, rồi kéo cá sao cho không đứt dây.'],
            ['new', '32 fish in 5 rarities. Time of day and the weather (snow, rain, storms, full moons) change which fish bite. Collect them all in the Fish Book.', '32 loài cá chia 5 độ hiếm. Giờ trong ngày và thời tiết (tuyết, mưa, giông, trăng tròn) đổi loại cá cắn câu. Sưu tầm đủ trong Sổ Cá.'],
            ['new', 'Legendary fish rise for the whole room: cast into the golden circle and fight over it together. Christmas brings two limited ones: the Reindeer Fish and the Santa Fish.', 'Cá huyền thoại xuất hiện cho cả phòng: quăng vào vòng vàng và cùng giành nhau. Dịp Noel có 2 con giới hạn: Cá Tuần Lộc và Cá Ông Già Tuyết.'],
            ['new', 'Sell your catch for coins, buy better rods and bait. Room records, a live catch feed, achievements and hats, English and Vietnamese.', 'Bán cá lấy xu, mua cần và mồi xịn hơn. Kỷ lục phòng, bảng tin vừa câu được, thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'bau-cua',
      name: 'Bầu Cua Tôm Cá',
      log: [
        {
          v: '1.1',
          d: '2026-12-23',
          items: [
            ['fix', 'Scrollbars match the game instead of the browser\'s white ones', 'Thanh cuộn hợp màu game, không còn thanh trắng mặc định'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-22',
          items: [
            ['new', 'First release: the New Year dice game. Bet on the deer, gourd, rooster, fish, crab and shrimp; the host shakes the bowl with three dice and everyone sees the bets land live.', 'Phát hành bản đầu: trò xúc xắc ngày Tết. Đặt cược vào nai, bầu, gà, cá, cua, tôm; chủ phòng lắc bát ba hột, cả phòng thấy ai đặt gì ngay lập tức.'],
            ['new', 'Everyone starts with 100 xu, 5 to 20 rounds, the richest player wins. Out of xu? A lì xì gets you back in. Achievements and hats, English and Vietnamese.', 'Mỗi người 100 xu, chơi 5 đến 20 ván, ai nhiều xu nhất thắng. Hết xu thì được lì xì để chơi tiếp. Thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'tien-len',
      name: 'Tiến Lên',
      log: [
        {
          v: '1.6',
          d: '2026-12-25',
          items: [
            ['up', 'Spades and clubs are easier to tell apart: both redrawn', 'Bích và chuồn dễ phân biệt hơn: vẽ lại cả hai'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-25',
          items: [
            ['fix', 'Stuck cards (thối) no longer count a card twice: four of a kind inside pairs in a row (e.g. 3 3 4 4 5 5 5 5) now costs −3, not −5.', 'Thối không còn tính trùng lá: tứ quý nằm trong dãy đôi thông (vd 3 3 4 4 5 5 5 5) giờ chỉ bị −3 thay vì −5.'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-23',
          items: [
            ['new', 'Out on 3♠ (đút 3 bích): go out with a lone 3♠ as your last play and the game stops, everyone else loses. Stuck with only 3♠ left: −2 (thối 3 bích).', 'Đút 3 bích: về nhất bằng lá 3♠ lẻ cuối cùng thì ván dừng, mọi người cùng thua. Còn đúng lá 3♠ khi hết ván: thối 3 bích −2.'],
            ['new', 'Frozen (cóng): when someone goes out and you have not played a card yet, you lose the game, −3 more, and your cards count as stuck.', 'Cóng: có người hết bài mà bạn chưa đánh lá nào thì thua ván, phạt thêm −3 và vẫn tính thối.'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-23',
          items: [
            ['new', 'At the end of a game everyone\'s leftover cards are shown face up, and the ones that cost points (thối) are marked in red.', 'Hết ván ngửa bài còn lại của mọi người, các lá bị tính thối được tô đỏ.'],
            ['new', 'Stuck cards (thối) pay the winner at the end: black 2 −1, red 2 −2, 3 pairs in a row −2, four of a kind −3, 4 pairs in a row −4.', 'Thối khi hết ván, trả cho người nhất: heo đen −1, heo đỏ −2, 3 đôi thông −2, tứ quý −3, 4 đôi thông −4.'],
            ['new', 'Instant win on the deal (tới trắng): four 2s, a dragon straight 3 → A, 5 pairs in a row, 6 pairs, or four 3s in the first game.', 'Tới trắng ngay khi chia: tứ quý heo, sảnh rồng 3 → A, 5 đôi thông, 6 đôi, hoặc tứ quý 3 ở ván đầu.'],
            ['new', 'Stacked chops (chặt chồng): beat the bomb that chopped and you take the whole pot plus 2; the last one chopped pays it all.', 'Chặt chồng: chặt đè bộ vừa chặt thì ăn cả phần trước cộng thêm 2 điểm, người bị chặt sau cùng chịu hết.'],
            ['new', 'Hints are easier: they glow only while you have nothing picked, and Play plays the glowing cards straight away. Pick your own cards and the hint steps aside. A 💡 button turns hints off.', 'Gợi ý dễ dùng hơn: chỉ sáng khi chưa chọn lá nào, bấm Đánh là ra luôn bộ đang sáng. Tự chọn lá khác thì gợi ý tắt. Có nút 💡 để tắt gợi ý.'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-23',
          items: [
            ['new', 'Play hints: on your turn the cards worth playing glow by themselves (chop a 2 when you can, keep your hand easy to finish). Pick a card and the best combo with it glows, e.g. pick 3 of 3 4 4 5 5 6 and 3 4 5 lights up. When nothing beats the table, it tells you to pass.', 'Gợi ý ra bài: tới lượt, các lá nên đánh tự phát sáng (chặt được heo thì gợi ý chặt, giữ bài dễ về). Chạm 1 lá thì cả bộ hay nhất có lá đó sáng lên, ví dụ có 3 4 4 5 5 6 chạm 3 thì sáng 3 4 5. Không có bài chặn thì nhắc bỏ lượt.'],
            ['new', 'Winner takes all (host setting): the game ends as soon as the first player is out, and they take 3 points from each of the others.', 'Luật nhất ăn tất (chủ phòng bật): ai hết bài đầu tiên thì ván kết thúc ngay, người đó ăn 3 điểm của mỗi người còn lại.'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-23',
          items: [
            ['fix', 'Scrollbars match the game instead of the browser\'s white ones', 'Thanh cuộn hợp màu game, không còn thanh trắng mặc định'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-22',
          items: [
            ['new', 'Tiến Lên (Southern Vietnamese "Go up") for 2 to 4 players: 13 cards each, 3 is lowest and 2 is highest, beat the play on the table or pass, first to empty the hand wins.', 'Tiến Lên miền Nam cho 2 đến 4 người: mỗi người 13 lá, 3 nhỏ nhất, 2 (heo) lớn nhất, chặn bài trên bàn hoặc bỏ lượt, ai hết bài trước thì thắng.'],
            ['new', 'Singles, pairs, triples, straights, pairs in a row and four of a kind; chop a 2 with 3 pairs in a row or four of a kind and the whole room sees "CHẶT HEO!".', 'Đánh rác, đôi, sám cô, sảnh, đôi thông, tứ quý; chặt heo bằng 3 đôi thông hoặc tứ quý, cả phòng thấy chữ "CHẶT HEO!".'],
            ['new', 'Points add up over games (1st +3 … 4th −3, chop bonus +2), a Tết table, hints on your pick, sort by rank or suit, achievements and hats, English and Vietnamese.', 'Điểm cộng dồn qua các ván (nhất +3 … bét −3, chặt heo +2), bàn chơi ngày Tết, gợi ý khi chọn bài, xếp theo số hoặc chất, thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'xi-dach',
      name: 'Xì Dách',
      log: [
        {
          v: '1.2',
          d: '2026-12-25',
          items: [
            ['up', 'Spades and clubs are easier to tell apart: both redrawn', 'Bích và chuồn dễ phân biệt hơn: vẽ lại cả hai'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-23',
          items: [
            ['fix', 'Scrollbars match the game instead of the browser\'s white ones', 'Thanh cuộn hợp màu game, không còn thanh trắng mặc định'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-22',
          items: [
            ['new', 'First release: Xì Dách, Vietnamese blackjack for the New Year. Get close to 21 and beat the dealer; the dealer moves around the table every round.', 'Phát hành bản đầu: Xì Dách ngày Tết. Rút bài cho sát 21 và thắng nhà cái; mỗi ván một người làm nhà cái, xoay vòng quanh bàn.'],
            ['new', 'Bet 5, 10 or 20, then everyone hits or stands at the same time (16 to stand). Blackjack, Double Ace and Five Cards pay double; the dealer checks hands one by one.', 'Cược 5, 10 hoặc 20 rồi mọi người cùng rút hoặc dằn (đủ 16 tuổi mới được dằn). Xì dách, Xì bàn, Ngũ linh ăn gấp đôi; nhà cái xét bài từng người.'],
            ['new', 'Everyone starts with 200 xu, out of xu means a lì xì to play on, the richest after the last round wins. Achievements and hats, English and Vietnamese.', 'Mỗi người 200 xu, hết xu được lì xì để chơi tiếp, hết ván cuối ai nhiều xu nhất thắng. Thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'hook-havoc',
      name: 'Hook Havoc',
      log: [
        {
          v: '1.9',
          d: '2026-12-23',
          items: [
            ['new', '3 new maps: Mushroom Forest, Sakura Garden and Neon City, each with its own mother lode', '3 map mới: Rừng nấm, Vườn anh đào và Thành phố neon, mỗi map có mỏ khổng lồ riêng'],
          ],
        },
        {
          v: '1.8',
          d: '2026-12-23',
          items: [
            ['up', 'Every map has its own mother lode', 'Mỗi map có mỏ vàng khổng lồ riêng'],
            ['up', 'The mother lode can be blown up again, but it takes 3 dynamite', 'Mỏ vàng khổng lồ lại cho nổ được, nhưng phải trúng 3 thuốc nổ'],
            ['new', 'Room events twice a round: ⚡ gold rush (×2 pay), 🌠 treasure rain, 🫨 earthquake, 🪽 flying chest', 'Mỗi hiệp 2 sự kiện: ⚡ giờ vàng (×2 tiền), 🌠 mưa kho báu, 🫨 động đất, 🪽 rương bay'],
          ],
        },
        {
          v: '1.7',
          d: '2026-12-23',
          items: [
            ['new', 'Seats are shuffled every round; your own seat glows and is marked ▼', 'Mỗi hiệp xáo chỗ đứng; chỗ của bạn sáng lên và có dấu ▼'],
          ],
        },
        {
          v: '1.6',
          d: '2026-12-23',
          items: [
            ['up', 'The mother lode cannot be blown up', 'Mỏ vàng khổng lồ không thể bị cho nổ'],
            ['new', 'Cursed bags 💀: reel one in and lose 150$ (blow it up with dynamite first)', 'Túi bị nguyền 💀: kéo lên là mất 150$ (cho nổ bằng thuốc nổ trước)'],
          ],
        },
        {
          v: '1.5',
          d: '2026-12-23',
          items: [
            ['up', 'Random mine every round, never one of the last 5 played', 'Mỗi hiệp một mỏ ngẫu nhiên, không trùng 5 mỏ vừa chơi'],
            ['new', 'The giant mother lode (1500$): up to 4 hooks tug it at once, the most pulls in 8 seconds wins', 'Mỏ vàng khổng lồ (1500$): tới 4 móc cùng kéo co, ai kéo nhiều nhất trong 8 giây sẽ thắng'],
            ['new', '4 new mines: Dragon Volcano, Star Mine, Jungle Temple and Haunted Night, each with its own treasures', 'Thêm 4 mỏ mới: Núi lửa rồng, Mỏ vũ trụ, Đền rừng rậm và Đêm ma quái, mỗi mỏ có kho báu riêng'],
          ],
        },
        {
          v: '1.4',
          d: '2026-12-23',
          items: [
            ['new', 'Everyone in the room is told when someone has a newer version of the game', 'Cả phòng được báo khi có người dùng bản game mới hơn'],
          ],
        },
        {
          v: '1.3',
          d: '2026-12-23',
          items: [
            ['fix', 'Wall decorations no longer look like items you can grab', 'Đồ trang trí trên vách không còn trông giống món kéo được'],
            ['up', 'The mine changes every round and goes through all 6 maps before repeating', 'Mỗi hiệp đổi một mỏ, đi hết 6 mỏ mới lặp lại'],
            ['new', 'Choose any number of rounds from 1 to 10', 'Tự chọn số hiệp từ 1 đến 10'],
            ['new', 'Watching a match? Tap ✋ to join from the next round (a bot gives up its seat if the mine is full); you start level with last place', 'Đang xem trận? Bấm ✋ để vào chơi từ hiệp sau (mỏ đầy thì bot nhường chỗ); bạn bắt đầu bằng tiền người bét'],
          ],
        },
        {
          v: '1.2',
          d: '2026-12-23',
          items: [
            ['up', 'Bots play more like casual players: slower, less precise, less greedy', 'Bot chơi giống người thường hơn: chậm hơn, kém chính xác, bớt tham'],
            ['new', '10 new badges and a Records page with your personal bests', 'Thêm 10 huy hiệu và trang Kỷ lục ghi thành tích cá nhân'],
            ['new', 'Shop: Hard hat (blocks one dynamite), Pickaxe (rocks pay ×4 and reel fast), Slow charm (calmer swing)', 'Cửa hàng: Mũ bảo hộ (chặn một lần nổ), Cuốc chim (đá giá ×4, kéo nhanh), Bùa chậm (móc lắc chậm hơn)'],
            ['new', 'Free fun items: send feedback after 30 minutes of play to unlock one', 'Đồ miễn phí vui nhộn: chơi đủ 30 phút rồi gửi góp ý để mở khóa một món'],
            ['new', 'Wardrobe: claws, ropes, winches, pets and catch effects, bought with coins earned in matches', 'Tủ đồ: càng, dây, tời, thú cưng và hiệu ứng khi kéo được đồ, mua bằng xu kiếm trong trận'],
            ['new', '5 new themed mines: Deep Sea, Frozen Gifts, Pharaoh\'s Tomb, Candy Land and Lunar New Year, each with its own treasures, critters and traps (or 🎲 a new mine every round)', '5 mỏ mới theo chủ đề: Đáy Biển, Băng Tuyết, Lăng Mộ Pharaoh, Xứ Kẹo và Tết, mỗi mỏ có kho báu, sinh vật và bẫy riêng (hoặc 🎲 đổi mỏ mỗi vòng)'],
          ],
        },
        {
          v: '1.1',
          d: '2026-12-23',
          items: [
            ['up', 'Slower swing and slower reel-in, so drops are easier to aim', 'Móc quay chậm hơn, kéo về chậm hơn, dễ canh thả hơn'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-23',
          items: [
            ['new', 'Hook Havoc: up to 6 players swing hooks over one night mine and grab gold, gems and mystery chests. Most money after the last round wins.', 'Hook Havoc: tối đa 6 người thả móc vào cùng một mỏ đêm, móc vàng, đá quý và rương bí ẩn. Hết hiệp cuối ai nhiều tiền nhất thắng.'],
            ['new', 'Tug of war: hook a catch someone else is reeling in and both of you tap fast to win it.', 'Kéo co: móc trúng vật người khác đang kéo thì cả hai bấm thật nhanh để giành.'],
            ['new', 'Dynamite blows up your own catch, or flies to the best catch someone else is reeling in. TNT barrels blow up everything around them.', 'Thuốc nổ phá vật mình đang kéo, hoặc bay tới vật đắt nhất người khác đang kéo. Thùng TNT nổ tung mọi thứ xung quanh.'],
            ['new', 'Shop between rounds (dynamite, power drink, lucky clover, gem lens) and an auction for the Magnet claw.', 'Cửa hàng giữa các hiệp (thuốc nổ, tăng lực, cỏ may, kính soi) và đấu giá Móc Nam Châm.'],
            ['new', 'Bots for small rooms, practice in the lobby, badges and hats, English and Vietnamese.', 'Bot cho phòng ít người, tập thử trong phòng chờ, huy hiệu và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'co-tuong',
      name: 'Cờ Tướng',
      log: [
        {
          v: '1.1',
          d: '2026-12-26',
          items: [
            ['fix', 'Switching to English no longer changes the pieces. Chinese characters are the default in both languages.', 'Chuyển sang tiếng Anh không còn đổi quân cờ. Cả hai ngôn ngữ đều mặc định chữ Hán.'],
            ['up', 'The picture pieces are redrawn: war helmet, two-wheeled chariot, soldier with a spear.', 'Vẽ lại bộ quân hình vẽ: tướng đội mũ trụ, xe hai bánh, lính cầm giáo.'],
          ],
        },
        {
          v: '1.0',
          d: '2026-12-25',
          items: [
            ['new', 'First release: xiangqi (Chinese chess) with the full rules, including facing generals and perpetual check.', 'Phát hành bản đầu: cờ tướng đủ luật, có lộ mặt tướng và chiếu mãi.'],
            ['new', 'Play the bot on your own: 5 levels from Beginner to Master, undo, and your game is still there when you come back. Everyone in the room can play one at the same time.', 'Tự chơi với máy: 5 mức từ Tập chơi tới Cao thủ, được đi lại, tắt app mở lại vẫn còn ván. Cả phòng cùng đấu máy một lúc được.'],
            ['new', 'Pieces with Chinese characters or with pictures, so nobody has to learn the characters first.', 'Mặt quân chữ Hán hoặc hình vẽ, không biết chữ Hán vẫn chơi được.'],
            ['new', 'Shared table for two with a clock, a queue and watchers. Achievements and hats, English and Vietnamese.', 'Bàn chung 2 người có đồng hồ, hàng chờ và khán giả. Thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
    {
      id: 'co-vay',
      name: 'Cờ Vây',
      log: [
        {
          v: '1.0',
          d: '2026-12-25',
          items: [
            ['new', 'First release: Go on 9×9, 13×13 and 19×19 boards, with captures, ko and area counting.', 'Phát hành bản đầu: cờ vây bàn 9×9, 13×13 và 19×19, có bắt quân, luật ko và đếm điểm.'],
            ['new', 'Play the bot on your own: 5 levels from Beginner to Master, undo, and your game is still there when you come back. Everyone in the room can play one at the same time.', 'Tự chơi với máy: 5 mức từ Tập chơi tới Cao thủ, được đi lại, tắt app mở lại vẫn còn ván. Cả phòng cùng đấu máy một lúc được.'],
            ['new', 'The app finds dead stones and counts the points for you. Both players can correct it, accept it or play on.', 'App tự tìm quân chết và đếm điểm. Hai người chơi sửa lại, đồng ý hoặc đánh tiếp đều được.'],
            ['new', 'Shared table for two with a clock, a queue and watchers. Achievements and hats, English and Vietnamese.', 'Bàn chung 2 người có đồng hồ, hàng chờ và khán giả. Thành tích và mũ, tiếng Anh và tiếng Việt.'],
          ],
        },
      ],
    },
  ];

  // Players whose feedback made it into the games. Newest last.
  const THANKS = ['con chó lừ đừ', 'Loc Le', 'LK', 'Sulyy', 'Hoang Pham', 'Nam'];
  // a small line under the thanks, shown only on that game's tab
  const NOTES = {
    'hook-havoc': { en: 'Sorry about your space bars, everyone 😆', vi: 'mình xin lũi phím cách của mí bạn ạ 😆' },
  };

  const L = {
    en: {
      title: "What's new",
      btnTitle: "What's new in this version",
      thanks: 'Thank you for the feedback',
      thanksLead: 'These players sent ideas that made the games better:',
      close: 'Close',
      types: { new: 'NEW', up: 'UPDATE', fix: 'FIX' },
    },
    vi: {
      title: 'Có gì mới',
      btnTitle: 'Xem lịch sử cập nhật',
      thanks: 'Cảm ơn các bạn đã góp ý',
      thanksLead: 'Những người chơi đã gửi ý tưởng giúp game hay hơn:',
      close: 'Đóng',
      types: { new: 'MỚI', up: 'CẢI TIẾN', fix: 'SỬA LỖI' },
    },
  };

  const CSS = `
.cl-back{position:fixed;inset:0;z-index:9998;display:grid;place-items:center;padding:16px;background:rgba(10,12,24,.72)}
.cl-box{width:min(520px,100%);max-height:min(640px,calc(100vh - 32px));display:flex;flex-direction:column;gap:10px;padding:16px;background:#232640;color:#f4f4f4;border:3px solid #ffcd75;text-align:left;font:inherit;font-size:14px}
.cl-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.cl-head h3{margin:0;font-size:18px}
.cl-tabs{display:flex;flex-wrap:wrap;gap:6px}
.cl-tabs button,.cl-close{font:inherit;font-size:13px;padding:5px 10px;cursor:pointer;border:2px solid #566c86;border-radius:0;background:transparent;color:#f4f4f4}
.cl-tabs button[aria-selected=true]{border-color:#ffcd75;background:#ffcd75;color:#1a1c2c;font-weight:700}
.cl-close:hover,.cl-tabs button:hover{border-color:#ffcd75}
.cl-body{overflow:auto;display:flex;flex-direction:column;gap:12px;padding-right:4px}
@supports not selector(::-webkit-scrollbar){.cl-body{scrollbar-width:thin;scrollbar-color:#566c86 #1a1c2c}}
.cl-body::-webkit-scrollbar{width:10px}
.cl-body::-webkit-scrollbar-track{background:#1a1c2c;box-shadow:inset 0 0 0 2px #333c57}
.cl-body::-webkit-scrollbar-thumb{background:#566c86;border:2px solid #1a1c2c;box-shadow:inset 2px 2px 0 #94b0c2,inset -2px -2px 0 #333c57}
.cl-body::-webkit-scrollbar-thumb:hover{background:#ffcd75}
.cl-body::-webkit-scrollbar-button{display:none;height:0}
.cl-ver h4{margin:0 0 6px;font-size:15px;display:flex;gap:8px;align-items:baseline}
.cl-ver h4 small{font-size:12px;opacity:.6;font-weight:400}
.cl-ver ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:5px}
.cl-ver li{display:flex;gap:8px;align-items:flex-start;line-height:1.4}
.cl-tag{flex:none;min-width:64px;text-align:center;font-size:11px;font-weight:700;padding:2px 4px;color:#1a1c2c}
.cl-tag.new{background:#a7f070}.cl-tag.up{background:#73eff7}.cl-tag.fix{background:#ff8c8c}
.cl-thanks{border-top:1px solid rgba(255,255,255,.15);padding-top:10px}
.cl-thanks h4{margin:0 0 4px;font-size:15px}
.cl-thanks p{margin:0 0 6px;opacity:.8}
.cl-names{display:flex;flex-wrap:wrap;gap:6px}
.cl-names span{padding:3px 10px;border:2px solid #ffcd75;color:#ffcd75;font-weight:700}
.cl-note{margin:8px 0 0!important;font-size:11px;opacity:.55!important;font-style:italic}
.cl-dot{display:inline-block;width:7px;height:7px;margin-left:5px;vertical-align:top;background:#ff5d6c;border-radius:50%}`;

  function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function injectCss() {
    if (document.getElementById('cl-css')) return;
    const s = h('style');
    s.id = 'cl-css';
    s.textContent = CSS;
    document.head.append(s);
  }
  const game = id => GAMES.find(g => g.id === id) || GAMES[0];
  const version = id => game(id).log[0].v;
  const seenKey = id => `f4t-changelog-seen.${id}`;
  function seen(id) {
    try {
      return localStorage.getItem(seenKey(id)) === version(id);
    } catch (e) {
      return true;
    }
  }
  function markSeen(id) {
    try {
      localStorage.setItem(seenKey(id), version(id));
    } catch (e) {
      /* storage blocked */
    }
  }

  function open({ game: id, lang }) {
    injectCss();
    const t = L[lang] || L.en;
    const vi = lang === 'vi';
    markSeen(id);
    document.querySelectorAll('.cl-dot').forEach(d => d.remove());
    const back = h('div', 'cl-back');
    const box = h('div', 'cl-box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', t.title);
    const close = () => back.remove();
    back.addEventListener('click', e => e.target === back && close());
    back.addEventListener('keydown', e => e.key === 'Escape' && close());

    const head = h('div', 'cl-head');
    const x = h('button', 'cl-close', t.close);
    x.type = 'button';
    x.onclick = close;
    head.append(h('h3', null, `📜 ${t.title}`), x);

    const tabs = h('div', 'cl-tabs');
    tabs.setAttribute('role', 'tablist');
    const body = h('div', 'cl-body');
    const show = gid => {
      tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.id === gid)));
      body.replaceChildren();
      game(gid).log.forEach(entry => {
        const ver = h('section', 'cl-ver');
        const h4 = h('h4', null, `v${entry.v}`);
        h4.append(h('small', null, entry.d));
        const ul = h('ul');
        entry.items.forEach(([type, en, vn]) => {
          const li = h('li');
          li.append(h('span', `cl-tag ${type}`, t.types[type] || type), h('span', null, vi ? vn : en));
          ul.append(li);
        });
        ver.append(h4, ul);
        body.append(ver);
      });
      if (THANKS.length) {
        const th = h('section', 'cl-thanks');
        const names = h('div', 'cl-names');
        THANKS.forEach(n => names.append(h('span', 'notranslate', `💛 ${n}`)));
        th.append(h('h4', null, `🙏 ${t.thanks}`), h('p', null, t.thanksLead), names);
        const note = NOTES[gid];
        if (note) th.append(h('p', 'cl-note', vi ? note.vi : note.en));
        body.append(th);
      }
      body.scrollTop = 0;
    };
    GAMES.forEach(g => {
      const b = h('button', null, g.name);
      b.type = 'button';
      b.dataset.id = g.id;
      b.setAttribute('role', 'tab');
      b.onclick = () => show(g.id);
      tabs.append(b);
    });
    show(game(id).id);

    box.append(head, tabs, body);
    back.append(box);
    document.body.append(back);
    x.focus();
  }

  // Fills an existing header button: "v1.6", with a dot until this version was opened once.
  function label(btn, { game: id, lang }) {
    if (!btn) return;
    injectCss();
    const t = L[lang] || L.en;
    btn.textContent = `v${version(id)}`;
    if (!seen(id)) btn.append(h('i', 'cl-dot'));
    btn.title = t.btnTitle;
    btn.setAttribute('aria-label', `${t.btnTitle} (v${version(id)})`);
  }

  window.F4TChangelog = { open, label, version };
})();
