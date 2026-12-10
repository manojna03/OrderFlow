
import bcrypt from "bcryptjs";

import * as userRepository
  from "../repositories/user.repository";

import { generateToken }
  from "../../../../shared/auth/jwt";

import { AppError } from "../errors";

import type {
  RegisterInput,
  LoginInput,
} from "../validators/auth.validator";

const BCRYPT_ROUNDS = Number(
  process.env.BCRYPT_ROUNDS || 12
);

if (
  !Number.isInteger(BCRYPT_ROUNDS) ||
  BCRYPT_ROUNDS < 10 ||
  BCRYPT_ROUNDS > 14
) {
  throw new Error("Invalid BCRYPT_ROUNDS");
}

const dummyHash = bcrypt.hashSync(
  "orderflow-dummy-password",
  BCRYPT_ROUNDS
);

export async function register(
  data: RegisterInput
) {
  const existingUser =
    await userRepository.getUserByEmail(
      data.email
    );

  if (existingUser) {
    throw new AppError(
      409,
      "Email already registered"
    );
  }

  const passwordHash = await bcrypt.hash(
    data.password,
    BCRYPT_ROUNDS
  );

  const user =
    await userRepository.createUser(
      data.name,
      data.email,
      passwordHash
    );

  return user;
}

export async function login(
  data: LoginInput
) {
  const user =
    await userRepository.getUserByEmail(
      data.email
    );

  const validPassword =
    await bcrypt.compare(
      data.password,
      user?.password_hash ?? dummyHash
    );

  if (
    !user ||
    !validPassword ||
    !user.is_active
  ) {
    throw new AppError(
      401,
      "Invalid email or password"
    );
  }

  const token = generateToken(
    user.id,
    user.role
  );

  return {
    access_token: token,
    token_type: "Bearer",

    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}

export async function getProfile(
  userId: string
) {
  const user =
    await userRepository.getUserById(
      userId
    );

  if (!user || !user.is_active) {
    throw new AppError(
      401,
      "Account unavailable"
    );
  }

  return user;
}

export async function getUsers(
  page: number,
  limit: number
) {
  const offset = (page - 1) * limit;

  const users =
    await userRepository.getUsers(
      limit,
      offset
    );

  return {
    page,
    limit,
    count: users.length,
    users,
  };
}
