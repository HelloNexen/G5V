<template>
  <v-container class="admin-button">
    <v-menu bottom offset-y open-on-hover>
      <template v-slot:activator="{ on, attrs }">
        <v-btn
          class="primary darken-1"
          v-bind="attrs"
          v-on="on"
          :loading="isLoading"
          :disabled="isLoading"
        >
          {{ $t("MatchAdmin.AdminTools") }}
        </v-btn>
      </template>
      <v-list v-if="user.super_admin == 1">
        <v-list-item
          v-for="(item, i) in superAdminItems"
          :key="i"
          @click="item.apiCall()"
        >
          <v-list-item-title>{{ item.title }}</v-list-item-title>
        </v-list-item>
      </v-list>
      <v-list v-else>
        <v-list-item
          v-for="(item, i) in items"
          :key="i"
          @click="item.apiCall()"
        >
          <v-list-item-title>{{ item.title }}</v-list-item-title>
        </v-list-item>
      </v-list>
      <v-bottom-sheet v-model="responseSheet" inset persistent>
        <v-sheet class="text-center" height="200px">
          <v-btn
            class="mt-6"
            text
            color="success"
            @click="
              responseSheet = !responseSheet;
              response = '';
              $emit('force-the-reload', true);
            "
          >
            close
          </v-btn>
          <div class="my-3">
            {{ response }}
          </div>
        </v-sheet>
      </v-bottom-sheet>
    </v-menu>
    <v-dialog v-model="cancelDialog" persistent max-width="600px">
      <v-card>
        <v-card-title>
          <span class="headline">
            {{ $t("MatchAdmin.CancelMatchConfirm") }}
          </span>
        </v-card-title>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="blue darken-1" text @click="cancelDialog = false">
            {{ $t("misc.No") }}
          </v-btn>
          <v-btn color="red darken-1" text @click="cancelCurrentMatch()">
            {{ $t("misc.Yes") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="restartDialog" persistent max-width="600px">
      <v-card>
        <v-card-title>
          <span class="headline">
            {{ $t("MatchAdmin.MatchRestartInfo") }}
          </span>
        </v-card-title>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            :disabled="isLoading"
            color="blue darken-1"
            text
            @click="restartDialog = false"
          >
            {{ $t("misc.No") }}
          </v-btn>
          <v-btn
            :disabled="isLoading"
            color="red darken-1"
            text
            @click="sendRestartMatch()"
          >
            {{ $t("misc.Yes") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="addDialog" persistent max-width="600px">
      <v-card>
        <v-card-title>
          <span class="headline">
            Add Player to Team or Spectator
          </span>
        </v-card-title>
        <v-card-text>
          <v-form ref="addPlayerForm">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <v-text-field
                    :label="$t('MatchAdmin.SteamLabel')"
                    :hint="$t('MatchAdmin.SteamHint')"
                    placeholder="7656..."
                    ref="steamID"
                    v-model="steamID"
                    required
                    :rules="[
                      () => !!steamID || $t('MatchAdmin.SteamRuleRequired')
                    ]"
                  />
                </v-col>
                <v-col cols="12">
                  <v-text-field
                    label="Nickname"
                    ref="nickname"
                    :hint="$t('MatchAdmin.SteamNicknameHint')"
                    v-model="nickname"
                    :rules="[
                      () =>
                        nickname.length <= 40 || $t('MatchAdmin.SteamNickRule')
                    ]"
                    counter="40"
                  />
                </v-col>
              </v-row>
            </v-container>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-btn color="darken-1" text @click="addDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-spacer></v-spacer>
          <v-btn color="darken-1" text @click="addPlayerToServer('spec')">
            {{ $t("MatchAdmin.AddToSpec") }}
          </v-btn>
          <v-btn color="blue darken-1" text @click="addPlayerToServer('team1')">
            {{ $t("MatchAdmin.AddTeam1") }}
          </v-btn>
          <v-btn
            color="yellow darken-1"
            text
            @click="addPlayerToServer('team2')"
          >
            {{ $t("MatchAdmin.AddTeam2") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="forfeitDialog" persistent max-width="600px">
      <v-card>
        <v-card-title>
          <span class="headline">
            {{ $t("MatchAdmin.ForfeitConfirm") }}
          </span>
        </v-card-title>
        <v-card-text>
          <v-container>
            <v-row>
              <v-col cols="12">
                {{ $t("MatchAdmin.ForfeitChoice") }}
              </v-col>
            </v-row>
          </v-container>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            color="darken-1"
            text
            @click="forfeitDialog = false"
            :disabled="isLoading"
            :loading="isLoading"
          >
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn
            color="blue darken-1"
            text
            @click="forfeitCurrentMatch(1)"
            :disabled="isLoading"
            :loading="isLoading"
          >
            {{ $t("MatchAdmin.ForfeitWinner1") }}
          </v-btn>
          <v-btn
            color="yellow darken-1"
            text
            @click="forfeitCurrentMatch(2)"
            :disabled="isLoading"
            :loading="isLoading"
          >
            {{ $t("MatchAdmin.ForfeitWinner2") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="rconDialog" persistent max-width="600px">
      <v-card>
        <v-card-title>
          <span class="headline">
            {{ $t("MatchAdmin.RCONDialog") }}
          </span>
        </v-card-title>
        <v-card-text>
          <v-form ref="rconForm">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <v-text-field
                    :label="$t('MatchAdmin.RCONCommand')"
                    :hint="$t('MatchAdmin.RCONHint')"
                    placeholder="status"
                    ref="rconCommand"
                    v-model="rconCommand"
                    required
                    :rules="[() => !!rconCommand || $t('misc.Required')]"
                  />
                </v-col>
              </v-row>
            </v-container>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="darken-1" text @click="rconDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="primary darken-1" text @click="sendRconCommand()">
            {{ $t("MatchAdmin.SendRCON") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog v-model="backupDialog" persistent max-width="600px">
      <v-card>
        <v-card-title>
          <span class="headline">
            {{ $t("MatchAdmin.LoadBackupFile") }}
          </span>
        </v-card-title>
        <v-card-text>
          <v-form ref="backupForm">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <v-select
                    v-model="selectedBackup"
                    :items="backups"
                    :rules="[v => !!v || $t('misc.Required')]"
                    :label="$t('MatchAdmin.Backup')"
                    required
                    ref="currentBackup"
                  />
                </v-col>
              </v-row>
            </v-container>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="darken-1" text @click="backupDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="primary darken-1" text @click="sendBackupRestore()">
            {{ $t("MatchAdmin.Restore") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <v-dialog shake v-model="serverChangeDialog" persistent max-width="600px">
      <v-card color="lighten-4">
        <v-card-title>
          <span class="headline">
            {{ $t("MatchAdmin.ChangeServer") }}
          </span>
        </v-card-title>
        <v-card-text>
          <v-form ref="serverForm">
            <v-container>
              <v-row>
                <v-col cols="12">
                  <v-card-text class="font-weight-bold">
                    {{ $t("MatchAdmin.ServerChangeNote") }}
                  </v-card-text>
                </v-col>
                <v-col cols="12">
                  <v-select
                    v-model="selectedServer"
                    :items="servers"
                    item-text="display_name"
                    item-value="id"
                    :rules="[v => !!v || $t('misc.Required')]"
                    :label="$t('CreateMatch.ServerLabel')"
                    required
                    ref="newServer"
                  />
                </v-col>
                <v-col cols="12">
                  <v-select
                    v-model="selectedBackup"
                    :items="serverChangeBackups"
                    :label="$t('MatchAdmin.Backup')"
                    ref="currentBackup"
                  />
                </v-col>
              </v-row>
            </v-container>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="darken-1" text @click="serverChangeDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="red darken-1" text @click="sendServerChange()">
            {{ $t("misc.Change") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
<script>
export default {
  props: {
    matchInfo: Object,
    user: Object
  },
  data() {
    return {
      response: "",
      responseSheet: false,
      cancelDialog: false,
      addDialog: false,
      restartDialog: false,
      forfeitDialog: false,
      rconDialog: false,
      backupDialog: false,
      serverChangeDialog: false,
      rconCommand: "",
      steamID: "",
      nickname: "",
      backups: [],
      selectedBackup: "",
      selectedServer: "",
      servers: [],
      isLoading: false
    };
  },

  watch: {
    addDialog() {
      this.$nextTick(() => {
        this.steamID = "";
        this.nickname = "";
        this.$refs.addPlayerForm.resetValidation();
      });
    },
    rconDialog() {
      this.$nextTick(() => {
        this.rconCommand = "";
        this.$refs.rconForm.resetValidation();
      });
    },
    backupDialog() {
      this.$nextTick(() => {
        this.selectedBackup = "";
        this.$refs.backupForm.resetValidation();
      });
    },
    serverChangeDialog() {
      this.$nextTick(() => {
        this.selectedServer = "";
        this.$refs.serverForm.resetValidation();
      });
    }
  },
  computed: {
    // Backups for a server change, newest first, and the choice of loading the match from the start ("").
    serverChangeBackups() {
      return [
        { text: this.$t("MatchAdmin.ServerChangeNoBackup"), value: "" },
        ...this.backups
      ];
    },
    items() {
      return [
        {
          title: this.$t("MatchAdmin.PauseMatch"),
          apiCall: async () => {
            this.isLoading = true;
            this.response = await this.PauseMatch(this.matchInfo.id);
            this.responseSheet = true;
            this.isLoading = false;
          }
        },
        {
          title: this.$t("MatchAdmin.UnpauseMatch"),
          apiCall: async () => {
            this.isLoading = true;
            this.response = await this.UnpauseMatch(this.matchInfo.id);
            this.isLoading = false;
            this.responseSheet = true;
          }
        },
        {
          title: this.$t("MatchAdmin.AddPlayerToServer"),
          apiCall: () => {
            this.addDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.ListBackups"),
          apiCall: async () => {
            let res = await this.GetMatchBackups(this.matchInfo.id);
            if (res.response) {
              this.backups = this.toBackupItems(res);
              this.backupDialog = true;
            } else {
              this.response = res.message;
              this.responseSheet = true;
            }
          }
        },
        {
          title: this.$t("MatchAdmin.MatchRestart"),
          apiCall: () => {
            this.restartDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.CancelMatch"),
          apiCall: () => {
            this.cancelDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.ForfeitMatch"),
          apiCall: () => {
            this.forfeitDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.ChangeServer"),
          apiCall: async () => {
            try {
              let res = await this.GetAllAvailableServers();
              if (Array.isArray(res)) {
                res.sort((a, b) => {
                  return (
                    a.user_id - this.user.id ||
                    b.public_server - a.public_server
                  );
                });
                this.servers = res;
                res = await this.GetRemoteBackups(this.matchInfo.id);
                this.backups = res.response ? this.toBackupItems(res) : [];
                // The newest backup by default.
                this.selectedBackup = this.serverChangeBackups[1]?.value || "";
              } else {
                this.response = res.message;
                this.responseSheet = true;
              }
            } finally {
              this.serverChangeDialog = true;
            }
          }
        }
      ];
    },
    superAdminItems() {
      return [
        {
          title: this.$t("MatchAdmin.PauseMatch"),
          apiCall: async () => {
            this.isLoading = true;
            this.response = await this.PauseMatch(this.matchInfo.id);
            this.responseSheet = true;
            this.isLoading = false;
          }
        },
        {
          title: this.$t("MatchAdmin.UnpauseMatch"),
          apiCall: async () => {
            this.isLoading = true;
            this.response = await this.UnpauseMatch(this.matchInfo.id);
            this.isLoading = false;
            this.responseSheet = true;
          }
        },
        {
          title: this.$t("MatchAdmin.AddPlayerToServer"),
          apiCall: () => {
            this.addDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.ListBackups"),
          apiCall: async () => {
            let res = await this.GetMatchBackups(this.matchInfo.id);
            if (res.response) {
              this.backups = this.toBackupItems(res);
              this.backupDialog = true;
            } else {
              this.response = res.message;
              this.responseSheet = true;
            }
          }
        },
        {
          title: this.$t("MatchAdmin.CancelMatch"),
          apiCall: () => {
            this.cancelDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.ForfeitMatch"),
          apiCall: () => {
            this.forfeitDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.MatchRestart"),
          apiCall: () => {
            this.restartDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.SendRCON"),
          apiCall: () => {
            this.rconDialog = true;
          }
        },
        {
          title: this.$t("MatchAdmin.ChangeServer"),
          apiCall: async () => {
            try {
              let res = await this.GetAllAvailableServers();
              if (Array.isArray(res)) {
                res.sort((a, b) => {
                  return (
                    a.user_id - this.user.id ||
                    b.public_server - a.public_server
                  );
                });
                this.servers = res;
                res = await this.GetRemoteBackups(this.matchInfo.id);
                this.backups = res.response ? this.toBackupItems(res) : [];
                // The newest backup by default.
                this.selectedBackup = this.serverChangeBackups[1]?.value || "";
              } else {
                this.response = res.message;
                this.responseSheet = true;
              }
            } finally {
              this.serverChangeDialog = true;
            }
          }
        }
      ];
    }
  },
  methods: {
    /**
     * Backup choices, newest first, worded the same for the restore and the server change: "Map 1 - de_inferno - Round 4
     * (2 - 1) - 14:52". Only the file name is sent.
     */
    toBackupItems(res) {
      if (Array.isArray(res.backups))
        return res.backups.map(b => ({
          text: this.backupText(b),
          value: b.file
        }));
      // Older API: the raw lines or file names, keeping only the file name.
      const lines = Array.isArray(res.response)
        ? res.response
        : String(res.response).split("\n");
      return lines
        .map(line => String(line).trim())
        .filter(line => /^[\w.-]+\.(json|cfg)(\s|$)/i.test(line))
        .map(line => ({ text: line, value: line.split(/\s+/)[0] }));
    },
    backupText(backup) {
      if (backup.map_number == null || backup.round == null)
        return backup.label || backup.file;
      const parts = [
        this.$t("MatchAdmin.BackupMap", { map: backup.map_number + 1 })
      ];
      if (backup.map_name) parts.push(backup.map_name);
      let round = this.$t("MatchAdmin.BackupRound", {
        round: backup.round + 1
      });
      if (backup.team1_score != null && backup.team2_score != null)
        round += ` (${backup.team1_score} - ${backup.team2_score})`;
      parts.push(round);
      const time = /(\d{2}:\d{2})/.exec(backup.saved_at || "");
      if (time) parts.push(time[1]);
      return parts.join(" - ");
    },
    async cancelCurrentMatch() {
      this.isLoading = true;
      let matchRes = await this.CancelMatch(this.matchInfo.id);
      this.response = matchRes;
      this.cancelDialog = false;
      this.isLoading = false;
      this.responseSheet = true;
      return;
    },
    async addPlayerToServer(teamChoice) {
      if (this.$refs.addPlayerForm.validate()) {
        this.isLoading = true;
        let addRes;
        let matchObject = [
          {
            steam_id: this.steamID,
            nickname: this.nickname,
            team_id: teamChoice
          }
        ];
        if (teamChoice == "spec") {
          addRes = await this.AddUserToSpectator(
            this.matchInfo.id,
            matchObject
          );
          this.response =
            addRes.response == null ? addRes.message : addRes.response;
        } else {
          addRes = await this.AddUserToTeam(this.matchInfo.id, matchObject);
          this.response =
            addRes.response == null ? addRes.message : addRes.response;
        }
        this.addDialog = false;
        this.isLoading = false;
        this.responseSheet = true;
      }
    },
    async forfeitCurrentMatch(team) {
      this.isLoading = true;
      let matchRes = await this.ForfeitMatch(this.matchInfo.id, team);
      this.response = matchRes;
      this.forfeitDialog = false;
      this.responseSheet = true;
      this.isLoading = false;
      return;
    },
    async sendRconCommand() {
      if (this.$refs.rconForm.validate()) {
        this.isLoading = true;
        let addRes;
        let matchObject = [
          {
            rcon_command: this.rconCommand
          }
        ];
        addRes = await this.SendRconCommandToMatch(
          this.matchInfo.id,
          matchObject
        );
        this.response =
          addRes.response == null ? addRes.message : addRes.response;
        this.rconDialog = false;
        this.isLoading = false;
        this.responseSheet = true;
      }
    },
    async sendBackupRestore() {
      if (this.$refs.backupForm.validate()) {
        this.isLoading = true;
        let backupRes;
        let backupObject = [
          {
            backup_name: this.selectedBackup
          }
        ];
        backupRes = await this.RestoreFromBackup(
          this.matchInfo.id,
          backupObject
        );
        this.response =
          backupRes.response == null ? backupRes.message : backupRes.response;
        this.backupDialog = false;
        this.isLoading = false;
        this.responseSheet = true;
      }
    },
    async sendServerChange() {
      if (this.$refs.serverForm.validate()) {
        this.isLoading = true;
        // One request: the API ends the match on the current server, releases it and restores the chosen backup
        // (or loads the match) on the new one, starting it first if it is a Pterodactyl server.
        let matchObject = [
          {
            match_id: this.matchInfo.id,
            server_id: this.selectedServer,
            backup_file: this.selectedBackup || undefined
          }
        ];
        const serverRes = await this.UpdateMatchInfo(matchObject);
        if (serverRes && serverRes.code === "SERVER_IN_USE") {
          // Another admin took that server since the list was loaded: keep the match where it is.
          this.response = this.$t("CreateMatch.ServerTaken");
          this.serverChangeDialog = false;
          this.isLoading = false;
          this.responseSheet = true;
          return;
        }
        this.response =
          serverRes.response == null ? serverRes.message : serverRes.response;
        this.serverChangeDialog = false;
        this.isLoading = false;
        this.responseSheet = true;
        this.$emit("force-the-reload");
      }
    },
    async sendRestartMatch() {
      this.isLoading = true;
      let matchRes = await this.RestartCurrentMatch(this.matchInfo.id);
      this.response = matchRes;
      this.restartDialog = false;
      this.responseSheet = true;
      this.isLoading = false;
      return;
    }
  }
};
</script>
