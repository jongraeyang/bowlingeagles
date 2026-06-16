let members =
    JSON.parse(
        localStorage.getItem("bts_members")
    ) || [
        { id: 1, name: "양종래", avg: 155 },
        { id: 2, name: "김OO", avg: 150 },
        { id: 3, name: "박OO", avg: 170 },
        { id: 4, name: "이OO", avg: 145 },
        { id: 5, name: "최OO", avg: 160 },
        { id: 6, name: "정OO", avg: 140 }
    ];

let selectedMembers = [];
let selectedTeamCount = 2;
let currentMatch = null;
let generatedPlans = [];

let selectedRule = "total";
let selectedGameCount = 4;
let handicapSettings = {
    enabled: true,
    values: {}
};

let currentGame = 1;
let gameScores = {};
let finalResult = null;

const teamNames = [
    "Alpha",
    "Bravo",
    "Charlie",
    "Delta"
];

renderMembers();
document
    .querySelectorAll(".team-count-btn")
    .forEach(btn => {

        btn.addEventListener("click", () => {

            document
                .querySelectorAll(".team-count-btn")
                .forEach(b => b.classList.remove("selected"));

            btn.classList.add("selected");

            selectedTeamCount =
                Number(btn.dataset.teamCount);
        });
    });

function renderMembers(){

    const grid =
        document.getElementById("memberGrid");

    grid.innerHTML = "";

    members.forEach(member => {

        const div =
            document.createElement("div");

        div.className = "member";

        const records =
            member.games || [];

        const realAvg =
            records.length > 0
                ? Math.round(
                    records.reduce((sum, g) => sum + g.score, 0)
                    / records.length
                )
                : member.avg;

        const bestScore =
            records.length > 0
                ? Math.max(...records.map(g => g.score))
                : "-";

        div.innerHTML = `
    <h3>${member.name}</h3>
    <p>평균 ${realAvg}</p>
    <p>최고 ${bestScore}</p>
    <p>기록 ${records.length}게임</p>
`;

        div.addEventListener("click", ()=>{

            div.classList.toggle("selected");

            if(selectedMembers.includes(member)){
                selectedMembers =
                    selectedMembers.filter(
                        m=>m!==member
                    );
            }
            else{
                selectedMembers.push(member);
            }

        });

        grid.appendChild(div);

    });

}
document
    .getElementById("generateBtn")
    .addEventListener("click", () => {

        if (selectedMembers.length < 2) {

            alert("참석자를 2명 이상 선택해주세요.");

            return;
        }


        generateTeams();

        showPage("pagePlans");
    });
function generateTeams() {

    generatedPlans = [];

    generatedPlans.push(
        createBestPlan(
            "추천안 1: 공정모드",
            3000
        )
    );

    generatedPlans.push(
        createRandomPlan(
            "추천안 2: 랜덤모드"
        )
    );

    generatedPlans.push(
        createStoryPlan(
            "추천안 3: 스토리모드"
        )
    );

    let html = "";

    generatedPlans.forEach(
        (plan, index) => {
            html += renderPlan(
                plan,
                index
            );
        }
    );

    document
        .getElementById("resultArea")
        .innerHTML = html;
}
function createBestPlan(title, repeat) {

    let bestTeams = null;
    let bestDiff = Infinity;

    for (let i = 0; i < repeat; i++) {

        const shuffled =
            [...selectedMembers]
                .sort(() => Math.random() - 0.5);

        const teams =
            splitIntoTeams(
                shuffled,
                selectedTeamCount
            );

        const diff =
            getPowerDiff(teams);

        if (diff < bestDiff) {

            bestDiff = diff;
            bestTeams = teams;
        }
    }

    return {
        title,
        teams: bestTeams,
        diff: bestDiff,
        comment: "가장 전력차가 적은 안정적인 편성입니다.",
        mode: "총합균형전 추천"
    };
}
function createRandomPlan(title) {

    const shuffled =
        [...selectedMembers]
            .sort(() => Math.random() - 0.5);

    const teams =
        splitIntoTeams(
            shuffled,
            selectedTeamCount
        );

    const diff =
        getPowerDiff(teams);

    return {
        title,
        teams,
        diff,
        comment: "밸런스보다 새로운 조합의 재미를 우선한 편성입니다.",
        mode: "일반전 추천"
    };
}
function createStoryPlan(title) {

    const sorted =
        [...selectedMembers]
            .sort((a, b) => b.avg - a.avg);

    const teams = [];

    for (let i = 0; i < selectedTeamCount; i++) {

        teams.push({
            name: teamNames[i],
            players: []
        });
    }

    sorted.forEach((player, index) => {

        const teamIndex =
            index % selectedTeamCount;

        teams[teamIndex]
            .players
            .push(player);
    });

    teams.forEach(team => {
        team.totalPower =
            getTeamScore(team.players);
    });

    const diff =
        getPowerDiff(teams);

    return {
        title,
        teams,
        diff,
        comment: "상위권 선수를 각 팀에 분산 배치한 스토리형 편성입니다.",
        mode: "라이벌 구도 추천"
    };
}
function getPlayerPower(player) {

    const records =
        player.games || [];

    if (records.length === 0) {
        return player.avg;
    }

    const avg =
        records.reduce((sum, g) => sum + g.score, 0)
        / records.length;

    return Math.round(avg);
}
function getTeamScore(team) {

    return team.reduce(
        (sum, player) => sum + getPlayerPower(player),
        0
    );
}
function renderPlan(plan, index) {

    const balanceScore =
        Math.max(
            0,
            100 - plan.diff
        );

    let teamHtml = "";

    plan.teams.forEach(team => {

        teamHtml += `

            <div class="team-card">

                <h3>
                ${team.name} Team
                </h3>

                <p>
                ${team.players
                .map(p => p.name)
                .join(" / ")}
                </p>

                <strong>
                예상전력
                ${team.totalPower}
                </strong>

                <p class="team-size">
                ${team.players.length}명
                </p>

            </div>

        `;
    });

    return `

        <div class="plan-card">

            <div class="analysis-card">

                <h3>${plan.title}</h3>

                <p>${plan.comment}</p>

                <p>
                추천 방식 :
                ${plan.mode}
                </p>

                <p>
                최대 전력차 :
                ${plan.diff}점
                </p>

                <p>
                균형도 :
                ${balanceScore}점
                </p>

            </div>

            <div class="team-wrap">
                ${teamHtml}
            </div>

            <button
                class="select-plan-btn"
                onclick="selectPlan(${index})">

                이 조합 사용

            </button>

        </div>

    `;
}
function selectPlan(index) {

    currentMatch =
        generatedPlans[index];

    let teamHtml = "";

    currentMatch.teams.forEach(team => {

        teamHtml += `

            <div class="team-card">

                <h3>
                ${team.name} Team
                </h3>

                <p>
                ${team.players
                .map(p => p.name)
                .join(" / ")}
                </p>

                <strong>
                예상전력
                ${team.totalPower}
                </strong>

            </div>

        `;
    });

    const matchArea =
        document.getElementById("matchArea");

    matchArea.innerHTML = `

    <div class="team-wrap">
        ${teamHtml}
    </div>

    <p class="match-mode">
        선택 모드 :
        ${currentMatch.title}
    </p>

    <div class="match-setting-box">

        <h3>경기방식 선택</h3>

        <div class="option-wrap">
            <button class="option-btn selected" data-rule="total">
                총합전
            </button>

            <button class="option-btn" data-rule="point">
                승점전
            </button>
        </div>

        <h3>게임 수 선택</h3>

        <div class="option-wrap">
            <button class="game-count-btn" data-game-count="3">
                3게임
            </button>

            <button class="game-count-btn selected" data-game-count="4">
                4게임
            </button>
        </div>

        <div id="ruleInfo" class="rule-info">
            총합전: 전체 게임 점수 합산으로 승부합니다. 핸디캡은 최종 1회 지급됩니다.
        </div>

        <div id="handicapArea"></div>

        <button id="startScoreBtn" onclick="startScoreInput()">
            점수 입력 시작
        </button>

    </div>

`;
    selectedRule = "total";
    selectedGameCount = 4;

    initializeHandicap();

    setTimeout(() => {
        bindMatchSettingEvents();
        renderHandicapArea();
    }, 0);

    showPage("pageMatch");
}
function showPage(pageId) {

    document
        .querySelectorAll(".page")
        .forEach(page => {
            page.classList.add("hidden");
        });

    document
        .getElementById(pageId)
        .classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}
function getTeamSizes(playerCount, teamCount) {

    const baseSize =
        Math.floor(playerCount / teamCount);

    const remainder =
        playerCount % teamCount;

    const sizes = [];

    for (let i = 0; i < teamCount; i++) {

        if (i < remainder) {
            sizes.push(baseSize + 1);
        }
        else {
            sizes.push(baseSize);
        }
    }

    return sizes;
}
function splitIntoTeams(players, teamCount) {

    const sizes =
        getTeamSizes(
            players.length,
            teamCount
        );

    const teams = [];

    let index = 0;

    for (let i = 0; i < teamCount; i++) {

        const teamPlayers =
            players.slice(
                index,
                index + sizes[i]
            );

        teams.push({
            name: teamNames[i],
            players: teamPlayers,
            totalPower: getTeamScore(teamPlayers)
        });

        index += sizes[i];
    }

    return teams;
}
function getPowerDiff(teams) {

    const powers =
        teams.map(team => team.totalPower);

    const maxPower =
        Math.max(...powers);

    const minPower =
        Math.min(...powers);

    return maxPower - minPower;
}
function saveMembers() {

    localStorage.setItem(
        "bts_members",
        JSON.stringify(members)
    );
}
function openMemberEditor() {

    const editor =
        document.getElementById("memberEditor");

    let html = `
        <h3>멤버 관리</h3>

        <div class="member-add-box">
            <input
                type="text"
                id="newMemberName"
                placeholder="새 멤버 이름">

            <input
                type="number"
                id="newMemberAvg"
                placeholder="평균">

            <button onclick="addNewMember()">
                추가
            </button>
        </div>
    `;

    members.forEach(member => {

        html += `

            <div class="member-edit-row">

                <input
                    type="text"
                    value="${member.name}"
                    id="name_${member.id}"
                    placeholder="이름">

                <input
                    type="number"
                    value="${member.avg}"
                    id="avg_${member.id}"
                    placeholder="평균">

                <button
                    class="delete-member-btn"
                    onclick="deleteMember(${member.id})">
                    삭제
                </button>

            </div>

        `;
    });

    html += `

        <button onclick="saveMemberEdits()">
            저장
        </button>

        <button class="secondary-btn" onclick="closeMemberEditor()">
            닫기
        </button>
    `;

    editor.innerHTML = html;
    editor.classList.remove("hidden");
}
function addNewMember() {

    const nameInput =
        document.getElementById("newMemberName");

    const avgInput =
        document.getElementById("newMemberAvg");

    const name =
        nameInput.value.trim();

    const avg =
        Number(avgInput.value);

    if (name === "") {
        alert("이름을 입력해주세요.");
        return;
    }

    if (!avg || avg <= 0) {
        alert("평균 점수를 입력해주세요.");
        return;
    }

    members.push({
        id: Date.now(),
        name: name,
        avg: avg
    });

    saveMembers();
    renderMembers();
    openMemberEditor();
}
function saveMemberEdits() {

    members.forEach(member => {

        const nameInput =
            document.getElementById(
                "name_" + member.id
            );

        const avgInput =
            document.getElementById(
                "avg_" + member.id
            );

        if (nameInput && avgInput) {

            member.name =
                nameInput.value.trim();

            member.avg =
                Number(avgInput.value);
        }
    });

    saveMembers();
    renderMembers();
    closeMemberEditor();

    alert("멤버 정보가 저장되었습니다.");
}
function deleteMember(id) {

    const target =
        members.find(member => member.id === id);

    if (!target) {
        return;
    }

    const ok =
        confirm(
            target.name +
            " 멤버를 삭제할까요?"
        );

    if (!ok) {
        return;
    }

    members =
        members.filter(
            member => member.id !== id
        );

    selectedMembers =
        selectedMembers.filter(
            member => member.id !== id
        );

    saveMembers();
    renderMembers();
    openMemberEditor();
}
function closeMemberEditor() {

    const editor =
        document.getElementById("memberEditor");

    editor.classList.add("hidden");
}
function bindMatchSettingEvents() {

    document
        .querySelectorAll(".option-btn")
        .forEach(btn => {

            btn.addEventListener("click", () => {

                document
                    .querySelectorAll(".option-btn")
                    .forEach(b => b.classList.remove("selected"));

                btn.classList.add("selected");

                selectedRule =
                    btn.dataset.rule;

                updateRuleInfo();
            });
        });

    document
        .querySelectorAll(".game-count-btn")
        .forEach(btn => {

            btn.addEventListener("click", () => {

                document
                    .querySelectorAll(".game-count-btn")
                    .forEach(b => b.classList.remove("selected"));

                btn.classList.add("selected");

                selectedGameCount =
                    Number(btn.dataset.gameCount);

                updateRuleInfo();
            });
        });
}
function updateRuleInfo() {

    const ruleInfo =
        document.getElementById("ruleInfo");

    if (selectedRule === "total") {

        ruleInfo.innerHTML =
            selectedGameCount +
            "게임 총합전: 전체 게임 점수 합산으로 승부합니다. 핸디캡은 최종 1회 지급됩니다.";
    }

    if (selectedRule === "point") {

        ruleInfo.innerHTML =
            selectedGameCount +
            "게임 승점전: 매 게임 승리팀이 승점 1점을 획득합니다. 핸디캡은 매게임 지급됩니다.";
    }
}
function startScoreInput() {

    currentGame = 1;

    gameScores = {};

    renderScorePage();

    showPage("pageScore");
}
function renderScorePage() {

    document
        .getElementById("gameTitle")
        .innerText =
        "Game " + currentGame;

    let html = "";

    html += renderPreviousScores();

    currentMatch.teams.forEach(team => {

        html += `

            <div class="score-team-box">

                <h3>
                    ${team.name} Team
                </h3>

        `;

        team.players.forEach(player => {

            html += `

                <div class="score-row">

                    <span>
                        ${player.name}
                    </span>

                    <input
                        type="number"
                        id="score_${player.id}"
                        placeholder="점수">

                </div>

            `;
        });

        html += `</div>`;
    });

    html += `

    <button
        onclick="fillTestScores()">

        테스트 점수 자동입력

    </button>

    <button
        onclick="saveGameScore()">

        Game${currentGame}
        저장

    </button>

`;

    document
        .getElementById("scoreInputArea")
        .innerHTML = html;
}
function saveGameScore() {

    const gameKey =
        "game" + currentGame;

    gameScores[gameKey] = {};

    currentMatch.teams.forEach(team => {

        team.players.forEach(player => {

            const scoreInput =
                document.getElementById(
                    "score_" + player.id
                );

            const score =
                Number(scoreInput.value);

            gameScores[gameKey][player.id] =
                score;
        });
    });

    if (currentGame < selectedGameCount) {

        currentGame++;

        renderScorePage();

        return;
    }

    finalResult =
        calculateFinalResult();

    savePlayerGameRecords();

    saveMembers();

    renderMembers();

    renderResultPage();

    showPage("pageResult");
}
function renderPreviousScores() {

    const savedGames =
        Object.keys(gameScores);

    if (savedGames.length === 0) {
        return "";
    }

    if (selectedRule === "total") {
        return renderTotalHistory(savedGames);
    }

    if (selectedRule === "point") {
        return renderPointHistory(savedGames);
    }

    return "";
}
function renderTotalHistory(savedGames) {

    let html = `
        <div class="previous-score-box">
            <h3>이전 게임 기록</h3>
    `;

    const totalByTeam = {};

    currentMatch.teams.forEach(team => {
        totalByTeam[team.name] = 0;
    });

    savedGames.forEach(gameKey => {

        html += `
            <div class="previous-game-card">
                <strong>
                    ${gameKey.replace("game", "Game ")}
                </strong>
        `;

        currentMatch.teams.forEach(team => {

            const teamScore =
                getTeamGameScore(
                    team,
                    gameKey
                );

            totalByTeam[team.name] += teamScore;

            html += `
                <p>
                    ${team.name} Team :
                    ${teamScore}점
                </p>
            `;
        });

        html += `
            </div>
        `;
    });

    html += `
        <div class="total-score-card">
            <h3>현재 누적 총합</h3>
    `;

    currentMatch.teams.forEach(team => {

        const rawTotal =
            totalByTeam[team.name];

        const handicap =
            getTeamHandicap(team);

        const adjustedTotal =
            rawTotal + handicap;

        html += `
        <p>
            ${team.name} Team :
            ${rawTotal}점
            ${handicap > 0
                ? " + " + handicap + " = " + adjustedTotal + "점"
                : ""
            }
        </p>
    `;
    });

    html += `
        </div>
    `;

    html += `
        </div>
    `;

    return html;
}
function renderPointHistory(savedGames) {

    let html = `
        <div class="previous-score-box">
            <h3>이전 게임 기록</h3>
    `;

    const pointsByTeam = {};

    currentMatch.teams.forEach(team => {
        pointsByTeam[team.name] = 0;
    });

    savedGames.forEach(gameKey => {

        let bestTeamName = "";
        let bestScore = -1;

        html += `
            <div class="previous-game-card">
                <strong>
                    ${gameKey.replace("game", "Game ")}
                </strong>
        `;

        currentMatch.teams.forEach(team => {

            const rawScore =
                getTeamGameScore(
                    team,
                    gameKey
                );

            const handicap =
                getTeamHandicap(team);

            const teamScore =
                rawScore + handicap;

            if (teamScore > bestScore) {
                bestScore = teamScore;
                bestTeamName = team.name;
            }

            html += `
               <p>
                   ${team.name} Team :
                   ${rawScore}점
                   ${handicap > 0
                        ? " + " + handicap + " = " + teamScore + "점"
                        : ""
                     }
               </p>
            `;
        });

        pointsByTeam[bestTeamName] += 1;

        html += `
            <p class="winner-line">
                → ${bestTeamName} Team 승
            </p>
        `;

        html += `
            </div>
        `;
    });

    html += `
        <div class="total-score-card">
            <h3>현재 승점</h3>
    `;

    currentMatch.teams.forEach(team => {

        html += `
            <p>
                ${team.name} Team :
                ${pointsByTeam[team.name]}점
            </p>
        `;
    });

    html += `
        </div>
    `;

    html += `
        </div>
    `;

    return html;
}
function getTeamGameScore(team, gameKey) {

    let total = 0;

    team.players.forEach(player => {

        total +=
            gameScores[gameKey][player.id] || 0;
    });

    return total;
}
function initializeHandicap() {

    handicapSettings = {
        enabled: true,
        values: {}
    };

    const maxPower =
        Math.max(
            ...currentMatch.teams.map(
                team => team.totalPower
            )
        );

    currentMatch.teams.forEach(team => {

        const handicap =
            maxPower - team.totalPower;

        handicapSettings.values[team.name] =
            handicap;
    });
}
function renderHandicapArea() {

    const handicapArea =
        document.getElementById("handicapArea");

    if (!handicapArea) {
        return;
    }

    const maxHandicap =
        Math.max(
            ...Object.values(
                handicapSettings.values
            )
        );

    let html = `
        <div class="handicap-box">

            <h3>AI 추천 핸디캡</h3>

            <div class="handicap-summary">
                +${maxHandicap}
            </div>
    `;

    currentMatch.teams.forEach(team => {

        const value =
            handicapSettings.values[team.name];

        if (value === 0) {
            return;
        }

        html += `

            <div class="handicap-row">

                <div class="handicap-team-name">
                    ${team.name} Team
                </div>

                <div class="handicap-control">

                    <button onclick="changeHandicap('${team.name}', -1)">
                        -
                    </button>

                    <span>
                        ${value}
                    </span>

                    <button onclick="changeHandicap('${team.name}', 1)">
                        +
                    </button>

                </div>

            </div>

        `;
    });

    if (maxHandicap === 0) {

        html += `
            <p class="no-handicap">
                추천 핸디캡 없음
            </p>
        `;
    }

    html += `

            <label class="handicap-toggle">

                <input
                    type="checkbox"
                    id="handicapEnabled"
                    ${handicapSettings.enabled ? "checked" : ""}
                    onchange="toggleHandicap()">

                핸디캡 사용

            </label>

        </div>
    `;

    handicapArea.innerHTML = html;
}
function changeHandicap(teamName, amount) {

    const currentValue =
        handicapSettings.values[teamName];

    const nextValue =
        Math.max(
            0,
            currentValue + amount
        );

    handicapSettings.values[teamName] =
        nextValue;

    renderHandicapArea();
}
function toggleHandicap() {

    const checkbox =
        document.getElementById(
            "handicapEnabled"
        );

    handicapSettings.enabled =
        checkbox.checked;
}
function getTeamHandicap(team) {

    if (!handicapSettings.enabled) {
        return 0;
    }

    return handicapSettings.values[team.name] || 0;
}
function getAdjustedTeamGameScore(team, gameKey) {

    const rawScore =
        getTeamGameScore(team, gameKey);

    const handicap =
        getTeamHandicap(team);

    if (selectedRule === "point") {
        return rawScore + handicap;
    }

    return rawScore;
}
function getAdjustedTeamTotalScore(team, savedGames) {

    let total = 0;

    savedGames.forEach(gameKey => {
        total += getTeamGameScore(team, gameKey);
    });

    if (selectedRule === "total") {
        total += getTeamHandicap(team);
    }

    return total;
}
function calculateFinalResult() {

    if (selectedRule === "total") {
        return calculateTotalResult();
    }

    if (selectedRule === "point") {
        return calculatePointResult();
    }

    return null;
}
function calculateTotalResult() {

    const results = [];

    currentMatch.teams.forEach(team => {

        let rawTotal = 0;

        Object.keys(gameScores)
            .forEach(gameKey => {

                rawTotal +=
                    getTeamGameScore(
                        team,
                        gameKey
                    );
            });

        const handicap =
            getTeamHandicap(team);

        const finalTotal =
            rawTotal + handicap;

        results.push({

            teamName: team.name,

            rawTotal,

            handicap,

            finalTotal

        });
    });

    results.sort(
        (a, b) =>
            b.finalTotal - a.finalTotal
    );

    return {

        winner:
            results[0].teamName,

        results

    };
}
function calculatePointResult() {

    const points = {};

    currentMatch.teams.forEach(team => {

        points[team.name] = 0;
    });

    Object.keys(gameScores)
        .forEach(gameKey => {

            let winnerTeam = "";
            let bestScore = -1;

            currentMatch.teams.forEach(team => {

                const score =
                    getAdjustedTeamGameScore(
                        team,
                        gameKey
                    );

                if (score > bestScore) {

                    bestScore = score;
                    winnerTeam = team.name;
                }
            });

            points[winnerTeam]++;
        });

    const results = [];

    currentMatch.teams.forEach(team => {

        results.push({

            teamName: team.name,

            points:
                points[team.name]
        });
    });

    results.sort(
        (a, b) =>
            b.points - a.points
    );

    return {

        winner:
            results[0].teamName,

        results

    };
}
function renderResultPage() {

    const resultArea =
        document.getElementById(
            "finalResultArea"
        );

    let html = "";

    html += `

        <div class="winner-title">

            🏆
            ${finalResult.winner}
            Team 우승

        </div>

    `;

    if (selectedRule === "total") {

        finalResult.results
            .forEach(result => {

                html += `

                <div class="result-card-row">

                    <h3>
                        ${result.teamName}
                        Team
                    </h3>

                    <p>
                        ${result.rawTotal}
                        ${result.handicap > 0
                        ? " + " +
                        result.handicap
                        : ""
                    }
                    </p>

                    <strong>
                        ${result.finalTotal}
                    </strong>

                </div>

            `;
            });
    }

    if (selectedRule === "point") {

        finalResult.results
            .forEach(result => {

                html += `

                <div class="result-card-row">

                    <h3>
                        ${result.teamName}
                        Team
                    </h3>

                    <strong>
                        ${result.points}
                        점
                    </strong>

                </div>

            `;
            });
    }

    resultArea.innerHTML =
        html;
}
document
    .getElementById(
        "closeResultBtn"
    )
    .addEventListener(
        "click",
        () => {

            showPage(
                "pageSetup"
            );
        }
);
function savePlayerGameRecords() {

    Object.keys(gameScores).forEach(gameKey => {

        currentMatch.teams.forEach(team => {

            team.players.forEach(player => {

                const score =
                    gameScores[gameKey][player.id];

                if (!score) {
                    return;
                }

                const member =
                    members.find(m => m.id === player.id);

                if (!member) {
                    return;
                }

                if (!member.games) {
                    member.games = [];
                }

                member.games.push({
                    date: new Date().toISOString(),
                    score: score,
                    team: team.name,
                    rule: selectedRule
                });
            });
        });
    });
}
function fillTestScores() {

    currentMatch.teams.forEach(team => {

        team.players.forEach(player => {

            const input =
                document.getElementById(
                    "score_" + player.id
                );

            if (!input) {
                return;
            }

            const base =
                getPlayerPower(player);

            const randomGap =
                Math.floor(
                    Math.random() * 41
                ) - 20;

            let testScore =
                base + randomGap;

            testScore =
                Math.max(80, testScore);

            testScore =
                Math.min(250, testScore);

            input.value =
                testScore;
        });
    });
}
function openRecordPage() {

    renderRecordList();

    showPage("pageRecords");
}
function renderRecordList() {

    const recordList =
        document.getElementById("recordList");

    let html = "";

    members.forEach(member => {

        const records =
            member.games || [];

        const avg =
            records.length > 0
                ? Math.round(
                    records.reduce((sum, g) => sum + g.score, 0)
                    / records.length
                )
                : member.avg;

        const best =
            records.length > 0
                ? Math.max(...records.map(g => g.score))
                : "-";

        html += `

            <div
                class="record-player-card"
                onclick="togglePlayerRecord(${member.id})">

                <h3>${member.name}</h3>

                <p>
                    평균 ${avg}
                    / 최고 ${best}
                    / 기록 ${records.length}게임
                </p>

                <div
                    id="recordDetail_${member.id}"
                    class="record-detail hidden">
                </div>

            </div>

        `;
    });

    recordList.innerHTML = html;
}
function togglePlayerRecord(memberId) {

    const member =
        members.find(m => m.id === memberId);

    const detail =
        document.getElementById(
            "recordDetail_" + memberId
        );

    if (!member || !detail) {
        return;
    }

    if (!detail.classList.contains("hidden")) {
        detail.classList.add("hidden");
        return;
    }

    const records =
        member.games || [];

    if (records.length === 0) {

        detail.innerHTML =
            `<p>아직 기록이 없습니다.</p>`;

        detail.classList.remove("hidden");
        return;
    }

    let html = "";

    records
        .map((record, originalIndex) => ({
            record,
            originalIndex
        }))
        .reverse()
        .forEach(item => {

            const record =
                item.record;

            const date =
                new Date(record.date)
                    .toLocaleDateString("ko-KR");

            html += `

        <div class="record-game-row">

            <span>
                ${date}
            </span>

            <strong>
                ${record.score}점
            </strong>

            <small>
                ${record.team} Team
            </small>

            <button
                class="delete-single-record-btn"
                onclick="deleteSingleRecord(event, ${memberId}, ${item.originalIndex})">
                삭제
            </button>

        </div>

    `;
        });

    detail.innerHTML = html;

    detail.classList.remove("hidden");
}
function deleteSingleRecord(event, memberId, recordIndex) {

    event.stopPropagation();

    const member =
        members.find(m => m.id === memberId);

    if (!member || !member.games) {
        return;
    }

    const ok =
        confirm(
            member.name +
            "님의 해당 기록을 삭제할까요?"
        );

    if (!ok) {
        return;
    }

    member.games.splice(recordIndex, 1);

    saveMembers();

    renderMembers();

    renderRecordList();

    setTimeout(() => {
        togglePlayerRecord(memberId);
    }, 0);
}