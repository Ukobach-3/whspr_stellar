#![no_std]

pub mod rooms;
pub mod types;
pub mod users;
pub mod error;

use rooms::rooms::RoomManager;
use soroban_sdk::{contract, contractimpl, contractevent, Address, Env, Map, String, symbol_short};
use types::{Room, RoomType, UserProfile, ClaimWindowConfig, DataKey};
use users::users::UserManager;
use crate::error::{Error};

#[contractevent]
#[derive(Clone, Debug)]
pub struct ClaimConfigUpdated {
    pub admin: Address,
    pub old_config: ClaimWindowConfig,
    pub new_config: ClaimWindowConfig,
}

#[contract]
pub struct WhsprContract;

#[contractimpl]
impl WhsprContract {
    // User Management Functions
    pub fn register_user(env: Env, account_id: Address, username: String) -> Result<(), Error> {
        UserManager::register_user(&env, account_id, username)
    }

    pub fn add_xp(env: Env, account_id: Address, xp_amount: u64, reason: String) -> Result<(), Error> {
        UserManager::add_xp(&env, account_id, xp_amount, types::XpReason::Custom(reason))
    }

    pub fn get_user(env: Env, account_id: Address) ->  Result<UserProfile, Error> {
        UserManager::get_user(&env, account_id)
    }

    // Room Management Functions
    pub fn create_room(
        env: Env,
        creator: Address,
        name: String,
        room_type: RoomType,
        settings: Map<String, String>,
    ) ->  Result<u128, Error> {
        RoomManager::create_room(&env, creator, name, room_type, settings)
    }

    pub fn join_room(env: Env, user: Address, room_id: u128) ->  Result<bool, Error> {
        RoomManager::join_room(&env, user, room_id)
    }

    pub fn leave_room(env: Env, user: Address, room_id: u128) ->  Result<bool, Error> {
        RoomManager::leave_room(&env, user, room_id)
    }

    pub fn get_room(env: Env, room_id: u128) ->  Result<Room, Error> {
        RoomManager::get_room(&env, room_id)
    }

    pub fn is_member(env: Env, user: Address, room_id: u128) ->  Result<bool, Error> {
        RoomManager::is_member(&env, user, room_id)
    }

    pub fn get_member_count(env: Env, room_id: u128) ->  Result<u32, Error> {
        RoomManager::get_member_count(&env, room_id)
    }

    pub fn update_room_settings(
        env: Env,
        creator: Address,
        room_id: u128,
        settings: Map<String, String>,
    ) -> Result<bool, Error>  {
        RoomManager::update_room_settings(&env, creator, room_id, settings)
    }

    pub fn deactivate_room(env: Env, creator: Address, room_id: u128) -> Result<bool, Error>  {
        RoomManager::deactivate_room(&env, creator, room_id)
    }

    // Claim Window Configuration Functions
    pub fn set_claim_window_config(env: Env, admin: Address, config: ClaimWindowConfig) -> Result<(), Error> {
        admin.require_auth();

        // Validate that admin is authorized
        let admin_key = DataKey::Admin;
        let stored_admin: Option<Address> = env.storage().persistent().get(&admin_key);
        
        // If admin is set, only the stored admin can update config
        // If admin is not set yet, allow the first caller to set it and update config
        if let Some(stored_admin_addr) = stored_admin {
            if admin != stored_admin_addr {
                return Err(Error::AdminNotAuthorized);
            }
        } else {
            // First time setting up - store the admin
            env.storage().persistent().set(&admin_key, &admin);
        }

        // Validate claim_validity_ledgers
        if config.claim_validity_ledgers == 0 || config.claim_validity_ledgers >= 1_000_000 {
            return Err(Error::InvalidClaimValidityLedgers);
        }

        // Get old config or create default
        let config_key = DataKey::ClaimWindowConfig;
        let old_config: ClaimWindowConfig = env.storage().persistent().get(&config_key).unwrap_or(ClaimWindowConfig {
            is_enabled: false,
            claim_validity_ledgers: 0,
        });

        // Store new config
        env.storage().persistent().set(&config_key, &config);

        // Emit event with old and new configs
        env.events().publish(
            (symbol_short!("claim_cfg_upd"),),
            (admin.clone(), old_config, config.clone()),
        );

        Ok(())
    }

    pub fn get_claim_window_config(env: Env) -> Result<ClaimWindowConfig, Error> {
        let config_key = DataKey::ClaimWindowConfig;
        let config: ClaimWindowConfig = env.storage().persistent().get(&config_key).unwrap_or(ClaimWindowConfig {
            is_enabled: false,
            claim_validity_ledgers: 0,
        });
        Ok(config)
    }
}

#[cfg(test)]
mod test;
